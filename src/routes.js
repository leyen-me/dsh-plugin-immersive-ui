/** Owner-only HTTP routes for background state, uploads and stored media. */

import crypto from 'node:crypto'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import {
  API_PREFIX,
  CLIENT_HEADER,
  CLIENT_HEADER_VALUE,
  MAX_JSON_BYTES,
  MAX_UPLOAD_BYTES,
  MEDIA_BY_EXT,
} from './constants.js'
import { parseRange } from './range.js'
import { StateError, isMediaId, mediaDescriptorForMime, sanitizeLabel } from './state.js'

class RequestError extends Error {
  constructor(code, message, status) {
    super(message)
    this.name = 'RequestError'
    this.code = code
    this.status = status
  }
}

function sendJson(response, status, payload) {
  if (response.writableEnded || response.destroyed) return
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.setHeader('x-content-type-options', 'nosniff')
  response.end(JSON.stringify(payload))
}

function mediaTypeOf(request) {
  const value = request.headers['content-type']
  if (typeof value !== 'string') return ''
  return value.split(';')[0].trim().toLowerCase()
}

function isJson(request) {
  return mediaTypeOf(request) === 'application/json'
}

function requireOwner(response, peer) {
  if (peer?.principal?.kind === 'owner') return true
  sendJson(response, 403, {
    ok: false,
    code: 'forbidden',
    message: 'This endpoint is owner-only.',
  })
  return false
}

function requireClientHeader(request, response) {
  if (request.headers[CLIENT_HEADER] === CLIENT_HEADER_VALUE) return true
  sendJson(response, 403, {
    ok: false,
    code: 'missing_client_header',
    message: 'Missing plugin request header.',
  })
  return false
}

async function readJsonBody(request, limit) {
  let size = 0
  const chunks = []
  for await (const chunk of request) {
    const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
    size += buffer.length
    if (size > limit) {
      throw new RequestError('payload_too_large', 'The request body is too large.', 413)
    }
    chunks.push(buffer)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  try {
    return JSON.parse(text)
  } catch {
    throw new RequestError('invalid_json', 'The request body must be valid JSON.', 400)
  }
}

function uploadLabel(header) {
  if (typeof header !== 'string' || header === '') return undefined
  let decoded
  try {
    decoded = decodeURIComponent(header)
  } catch {
    decoded = header
  }
  return sanitizeLabel(decoded)
}

function fail(response, error, logger, route) {
  if (error instanceof StateError || error instanceof RequestError) {
    sendJson(response, error.status, { ok: false, code: error.code, message: error.message })
    return
  }
  try {
    logger?.warn?.(`immersive-ui route ${route} failed: ${error?.stack ?? error?.message ?? String(error)}`)
  } catch {
    /* logging must not mask the response */
  }
  sendJson(response, 500, { ok: false, code: 'internal_error', message: 'Request failed.' })
}

async function handleState(request, response, peer, store, jsonLimit, logger) {
  if (!requireOwner(response, peer)) return
  if (!requireClientHeader(request, response)) return
  const method = request.method
  try {
    if (method === 'GET') {
      sendJson(response, 200, { ok: true, state: store.getState() })
      return
    }
    if (method === 'PATCH') {
      if (!isJson(request)) {
        sendJson(response, 415, {
          ok: false,
          code: 'unsupported_media_type',
          message: 'Send application/json.',
        })
        return
      }
      const body = await readJsonBody(request, jsonLimit)
      const state = await store.applyPatch(body)
      sendJson(response, 200, { ok: true, state })
      return
    }
    response.setHeader('allow', 'GET, PATCH')
    sendJson(response, 405, {
      ok: false,
      code: 'method_not_allowed',
      message: 'Use GET or PATCH.',
    })
  } catch (error) {
    fail(response, error, logger, 'state')
  }
}

async function handleUpload(request, response, peer, store, uploadLimit, logger) {
  if (!requireOwner(response, peer)) return
  if (!requireClientHeader(request, response)) return
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST')
    sendJson(response, 405, {
      ok: false,
      code: 'method_not_allowed',
      message: 'Use POST.',
    })
    return
  }
  const mime = mediaTypeOf(request)
  const descriptor = mediaDescriptorForMime(mime)
  if (descriptor === null) {
    sendJson(response, 415, {
      ok: false,
      code: 'unsupported_media_type',
      message: 'Unsupported media type.',
    })
    return
  }
  const declared = Number(request.headers['content-length'])
  if (Number.isFinite(declared) && declared > uploadLimit) {
    request.resume()
    sendJson(response, 413, {
      ok: false,
      code: 'upload_too_large',
      message: 'The uploaded file is too large.',
    })
    return
  }

  const mediaId = crypto.randomUUID()
  const finalPath = path.join(store.mediaDir, `${mediaId}.${descriptor.ext}`)
  const temporaryPath = path.join(store.mediaDir, `.upload-${mediaId}.part`)
  let saved = false
  try {
    let size = 0
    const limiter = new Transform({
      transform(chunk, _encoding, callback) {
        size += chunk.length
        if (size > uploadLimit) {
          callback(new RequestError('upload_too_large', 'The uploaded file is too large.', 413))
          return
        }
        callback(null, chunk)
      },
    })
    await pipeline(
      request,
      limiter,
      fs.createWriteStream(temporaryPath, { flags: 'wx', mode: 0o600 }),
    )
    if (size === 0) {
      throw new RequestError('empty_upload', 'The uploaded file is empty.', 400)
    }
    await fsp.rename(temporaryPath, finalPath)
    const source = {
      kind: 'file',
      type: descriptor.type,
      mediaId,
      ext: descriptor.ext,
    }
    const label = uploadLabel(request.headers['x-file-name'])
    if (label !== undefined) source.label = label
    const state = await store.commitUpload(source)
    saved = true
    sendJson(response, 200, { ok: true, state })
  } catch (error) {
    fail(response, error, logger, 'upload')
  } finally {
    if (!saved) {
      try {
        await fsp.rm(finalPath, { force: true })
      } catch {
        /* best-effort cleanup */
      }
    }
    try {
      await fsp.rm(temporaryPath, { force: true })
    } catch {
      /* best-effort cleanup */
    }
  }
}

async function handleMedia(request, response, peer, store, mediaPrefix, logger) {
  if (!requireOwner(response, peer)) return
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('allow', 'GET, HEAD')
    sendJson(response, 405, {
      ok: false,
      code: 'method_not_allowed',
      message: 'Use GET or HEAD.',
    })
    return
  }
  try {
    const url = new URL(request.url ?? '/', 'http://localhost')
    if (!url.pathname.startsWith(mediaPrefix)) {
      sendJson(response, 404, { ok: false, code: 'not_found', message: 'File not found.' })
      return
    }
    const name = url.pathname.slice(mediaPrefix.length)
    const dot = name.lastIndexOf('.')
    if (dot <= 0 || name.includes('/')) {
      sendJson(response, 404, { ok: false, code: 'not_found', message: 'File not found.' })
      return
    }
    const mediaId = name.slice(0, dot)
    const ext = name.slice(dot + 1).toLowerCase()
    const entry = MEDIA_BY_EXT[ext]
    if (
      entry === undefined
      || !isMediaId(mediaId)
      || name !== `${mediaId}.${ext}`
    ) {
      sendJson(response, 404, { ok: false, code: 'not_found', message: 'File not found.' })
      return
    }
    const filePath = path.join(store.mediaDir, name)
    let stat
    try {
      stat = await fsp.stat(filePath)
    } catch {
      sendJson(response, 404, { ok: false, code: 'not_found', message: 'File not found.' })
      return
    }
    if (!stat.isFile()) {
      sendJson(response, 404, { ok: false, code: 'not_found', message: 'File not found.' })
      return
    }

    const range = parseRange(request.headers.range, stat.size)
    if (range !== null && 'invalid' in range) {
      response.statusCode = 416
      response.setHeader('content-range', `bytes */${stat.size}`)
      response.setHeader('accept-ranges', 'bytes')
      response.setHeader('cache-control', 'no-store')
      response.end()
      return
    }
    const start = range?.start ?? 0
    const end = range?.end ?? (stat.size === 0 ? 0 : stat.size - 1)
    const length = stat.size === 0 ? 0 : end - start + 1
    response.statusCode = range === null ? 200 : 206
    response.setHeader('content-type', entry.mime)
    response.setHeader('content-length', String(length))
    response.setHeader('accept-ranges', 'bytes')
    // Background files are private and can be removed by the user at any time.
    // Avoid leaving previously served copies behind in a long-lived browser cache.
    response.setHeader('cache-control', 'private, no-store')
    response.setHeader('x-content-type-options', 'nosniff')
    response.setHeader('content-disposition', 'inline')
    if (range !== null) {
      response.setHeader('content-range', `bytes ${start}-${end}/${stat.size}`)
    }
    if (request.method === 'HEAD' || stat.size === 0) {
      response.end()
      return
    }
    try {
      await pipeline(fs.createReadStream(filePath, { start, end }), response)
    } catch (error) {
      try {
        logger?.warn?.(`immersive-ui media stream failed: ${error?.message ?? String(error)}`)
      } catch {
        /* logging only */
      }
      if (!response.destroyed) response.destroy(error)
    }
  } catch (error) {
    fail(response, error, logger, 'media')
  }
}

/** Register the plugin's HTTP endpoints on the current WebServer. */
export function registerRoutes(ctx, store, options = {}) {
  const apiPrefix = options.apiPrefix ?? API_PREFIX
  const mediaRoutePath = `${apiPrefix}/media`
  const mediaPrefix = `${apiPrefix}/media/`
  const uploadLimit = options.maxUploadBytes ?? MAX_UPLOAD_BYTES
  const jsonLimit = options.maxJsonBytes ?? MAX_JSON_BYTES
  const logger = options.logger ?? ctx.logger
  const routes = [
    {
      kind: 'exact',
      path: `${apiPrefix}/state`,
      auth: 'required',
      handler: (request, response, peer) => handleState(request, response, peer, store, jsonLimit, logger),
    },
    {
      kind: 'exact',
      path: `${apiPrefix}/media`,
      auth: 'required',
      handler: (request, response, peer) => handleUpload(request, response, peer, store, uploadLimit, logger),
    },
    {
      kind: 'prefix',
      // DSH prefix routes match `pathname === path` or `pathname.startsWith(path + '/')`.
      // Register without the trailing slash so `/media/<uuid>.<ext>` reaches this handler.
      path: mediaRoutePath,
      auth: 'required',
      handler: (request, response, peer) => handleMedia(request, response, peer, store, mediaPrefix, logger),
    },
  ]
  for (const route of routes) {
    ctx.effect(
      () => ctx.webServer.register(route),
      `immersive-ui: ${route.kind} route ${route.path}`,
    )
  }
}
