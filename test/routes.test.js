import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { registerRoutes } from '../src/routes.js'
import { ImmersiveStore } from '../src/store.js'

const OWNER = { principal: { kind: 'owner' } }
const CLIENT_HEADERS = { 'x-dsh-immersive-ui': '1' }
const UUID_PATTERN = /^[0-9a-f-]{36}$/

function harness(t, { peer = OWNER, maxUploadBytes } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-immersive-ui-routes-'))
  const store = new ImmersiveStore({ dataDir: dir }).init()
  const routes = []
  const ctx = {
    logger: { warn() {} },
    effect(effect) {
      const dispose = effect()
      return typeof dispose === 'function' ? dispose : () => {}
    },
    webServer: {
      register(route) {
        routes.push(route)
        return () => {}
      },
    },
  }
  registerRoutes(ctx, store, { logger: ctx.logger, ...(maxUploadBytes === undefined ? {} : { maxUploadBytes }) })
  const server = http.createServer((request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname
    const exact = routes.find((route) => route.kind === 'exact' && route.path === pathname)
    const prefix = routes
      .filter((route) => route.kind === 'prefix'
        && (pathname === route.path || pathname.startsWith(`${route.path}/`)))
      .sort((a, b) => b.path.length - a.path.length)[0]
    const route = exact ?? prefix
    if (route === undefined) {
      response.statusCode = 404
      response.end('not found')
      return
    }
    Promise.resolve()
      .then(() => route.handler(request, response, peer))
      .catch((error) => {
        if (!response.headersSent) {
          response.statusCode = 500
          response.end(String(error))
        } else {
          response.destroy(error)
        }
      })
  })
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve))
    fs.rmSync(dir, { recursive: true, force: true })
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      resolve({
        base: `http://127.0.0.1:${address.port}`,
        store,
        routes,
      })
    })
  })
}

function api(base, pathname, init = {}) {
  return fetch(`${base}${pathname}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
    },
  })
}

test('state routes are owner-only and require the client header', async (t) => {
  const guest = await harness(t, { peer: { principal: { kind: 'guest' } } })
  let response = await api(guest.base, '/plugins/immersive-ui/state', { headers: CLIENT_HEADERS })
  assert.equal(response.status, 403)
  assert.equal((await response.json()).code, 'forbidden')

  const owner = await harness(t)
  response = await api(owner.base, '/plugins/immersive-ui/state')
  assert.equal(response.status, 403)
  assert.equal((await response.json()).code, 'missing_client_header')

  response = await api(owner.base, '/plugins/immersive-ui/state', {
    method: 'PUT',
    headers: CLIENT_HEADERS,
  })
  assert.equal(response.status, 405)
  assert.equal((await response.json()).code, 'method_not_allowed')
})

test('registers the media prefix route in the shape DSH matches', async (t) => {
  const { routes } = await harness(t)
  const prefix = routes.find((route) => route.kind === 'prefix')
  assert.equal(prefix?.path, '/plugins/immersive-ui/media')
  const sample = '/plugins/immersive-ui/media/00000000-0000-4000-8000-000000000001.png'
  assert.ok(sample === prefix.path || sample.startsWith(`${prefix.path}/`))
})

test('state round trip, validation and persistence', async (t) => {
  const { base, store } = await harness(t)
  let response = await api(base, '/plugins/immersive-ui/state', { headers: CLIENT_HEADERS })
  assert.equal(response.status, 200)
  const initial = await response.json()
  assert.equal(initial.ok, true)
  assert.equal(initial.state.source.kind, 'none')
  assert.equal(initial.state.appearance.scrim, 30)

  response = await api(base, '/plugins/immersive-ui/state', {
    method: 'PATCH',
    headers: { ...CLIENT_HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify({ appearance: { scrim: 55, blur: 10 } }),
  })
  assert.equal(response.status, 200)
  const patched = await response.json()
  assert.equal(patched.state.appearance.scrim, 55)
  assert.equal(patched.state.appearance.blur, 10)
  assert.equal(store.getState().appearance.blur, 10)

  response = await api(base, '/plugins/immersive-ui/state', {
    method: 'PATCH',
    headers: { ...CLIENT_HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify({ appearance: { blur: 99 } }),
  })
  assert.equal(response.status, 400)
  assert.equal((await response.json()).code, 'invalid_appearance')

  response = await api(base, '/plugins/immersive-ui/state', {
    method: 'PATCH',
    headers: { ...CLIENT_HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify({ coverage: { leftSidebar: true } }),
  })
  assert.equal(response.status, 200)
  const covered = await response.json()
  assert.deepEqual(covered.state.coverage, { conversation: true, leftSidebar: true })

  response = await api(base, '/plugins/immersive-ui/state', {
    method: 'PATCH',
    headers: { ...CLIENT_HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify({ coverage: { leftSidebar: 'yes' } }),
  })
  assert.equal(response.status, 400)
  assert.equal((await response.json()).code, 'invalid_coverage')

  response = await api(base, '/plugins/immersive-ui/state', {
    method: 'PATCH',
    headers: { ...CLIENT_HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify({ source: { kind: 'url', type: 'image', url: 'file:///etc/passwd' } }),
  })
  assert.equal(response.status, 400)
  assert.equal((await response.json()).code, 'invalid_url')

  response = await api(base, '/plugins/immersive-ui/state', {
    method: 'PATCH',
    headers: { ...CLIENT_HEADERS, 'content-type': 'text/plain' },
    body: '{}',
  })
  assert.equal(response.status, 415)

  response = await api(base, '/plugins/immersive-ui/state', {
    method: 'PATCH',
    headers: { ...CLIENT_HEADERS, 'content-type': 'application/json' },
    body: '{not json',
  })
  assert.equal(response.status, 400)
  assert.equal((await response.json()).code, 'invalid_json')
})

test('upload stores a file, serves it with range support, and removal cleans up', async (t) => {
  const { base, store } = await harness(t)
  await store.applyPatch({ coverage: { leftSidebar: true } })
  const bytes = Buffer.from('fake png bytes for range tests')
  let response = await api(base, '/plugins/immersive-ui/media', {
    method: 'POST',
    headers: {
      ...CLIENT_HEADERS,
      'content-type': 'image/png',
      'x-file-name': encodeURIComponent('my holiday.png'),
    },
    body: bytes,
  })
  assert.equal(response.status, 200)
  const uploaded = await response.json()
  assert.equal(uploaded.state.source.kind, 'file')
  assert.equal(uploaded.state.source.type, 'image')
  assert.equal(uploaded.state.source.ext, 'png')
  assert.equal(uploaded.state.source.label, 'my holiday.png')
  assert.equal(uploaded.state.enabled, true)
  assert.deepEqual(uploaded.state.coverage, { conversation: true, leftSidebar: true })
  assert.match(uploaded.state.source.mediaId, UUID_PATTERN)

  const mediaPath = `/plugins/immersive-ui/media/${uploaded.state.source.mediaId}.png`
  response = await api(base, mediaPath)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'image/png')
  assert.equal(response.headers.get('accept-ranges'), 'bytes')
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes)

  response = await api(base, mediaPath, { headers: { range: 'bytes=5-12' } })
  assert.equal(response.status, 206)
  assert.equal(response.headers.get('content-range'), `bytes 5-12/${bytes.length}`)
  assert.equal(response.headers.get('content-length'), '8')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes.subarray(5, 13))

  response = await api(base, mediaPath, { headers: { range: 'bytes=999-' } })
  assert.equal(response.status, 416)

  response = await api(base, mediaPath, { method: 'HEAD' })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-length'), String(bytes.length))
  assert.equal(await response.text(), '')

  response = await api(base, '/plugins/immersive-ui/state', {
    method: 'PATCH',
    headers: { ...CLIENT_HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify({ source: { kind: 'none' } }),
  })
  assert.equal(response.status, 200)
  response = await api(base, mediaPath)
  assert.equal(response.status, 404)
  assert.equal(fs.existsSync(path.join(store.mediaDir, `${uploaded.state.source.mediaId}.png`)), false)
})

test('upload rejects bad types, oversized and empty bodies', async (t) => {
  const { base } = await harness(t, { maxUploadBytes: 16 })
  let response = await api(base, '/plugins/immersive-ui/media', {
    method: 'POST',
    headers: { ...CLIENT_HEADERS, 'content-type': 'image/svg+xml' },
    body: '<svg/>',
  })
  assert.equal(response.status, 415)
  assert.equal((await response.json()).code, 'unsupported_media_type')

  response = await api(base, '/plugins/immersive-ui/media', {
    method: 'POST',
    headers: { ...CLIENT_HEADERS, 'content-type': 'image/png' },
    body: 'x'.repeat(32),
  })
  assert.equal(response.status, 413)
  assert.equal((await response.json()).code, 'upload_too_large')

  response = await api(base, '/plugins/immersive-ui/media', {
    method: 'POST',
    headers: { ...CLIENT_HEADERS, 'content-type': 'image/png' },
    body: Buffer.alloc(0),
  })
  assert.equal(response.status, 400)
  assert.equal((await response.json()).code, 'empty_upload')
})

test('media paths reject traversal and malformed names', async (t) => {
  const { base } = await harness(t)
  for (const pathname of [
    '/plugins/immersive-ui/media/../state.json',
    '/plugins/immersive-ui/media/00000000-0000-4000-8000-000000000001.html',
    '/plugins/immersive-ui/media/not-a-uuid.png',
    '/plugins/immersive-ui/media/',
  ]) {
    const response = await api(base, pathname)
    assert.equal(response.status, 404, pathname)
  }
})
