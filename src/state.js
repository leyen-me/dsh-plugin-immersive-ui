/** Schema, validation and patch semantics for the persisted background state. */

import {
  MEDIA_BY_EXT,
  MEDIA_BY_MIME,
  MEDIA_EXTENSIONS_BY_TYPE,
} from './constants.js'

export const STATE_VERSION = 1
export const DEFAULT_APPEARANCE = Object.freeze({ scrim: 30, blur: 4 })
export const DEFAULT_COVERAGE = Object.freeze({ conversation: true, leftSidebar: false })
export const LIMITS = Object.freeze({
  scrim: Object.freeze({ min: 0, max: 90 }),
  blur: Object.freeze({ min: 0, max: 24 }),
  urlLength: 2048,
  labelLength: 160,
})

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** A request or state validation failure with a stable code and HTTP status. */
export class StateError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'StateError'
    this.code = code
    this.status = status
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

export function defaultState() {
  return {
    version: STATE_VERSION,
    enabled: false,
    source: { kind: 'none' },
    appearance: { ...DEFAULT_APPEARANCE },
    coverage: { ...DEFAULT_COVERAGE },
  }
}

export function cloneState(state) {
  return clone(state)
}

export function isMediaId(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value)
}

export function mediaFileName(source) {
  return `${source.mediaId}.${source.ext}`
}

/** Keep a display-only file name free of paths and control characters. */
export function sanitizeLabel(value) {
  if (typeof value !== 'string') return undefined
  const base = value.split(/[\\/]/).pop() ?? ''
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, LIMITS.labelLength)
  return cleaned === '' ? undefined : cleaned
}

/** Validate an http(s) URL and return its trimmed text. */
export function cleanHttpUrl(value) {
  if (typeof value !== 'string') {
    throw new StateError('invalid_url', 'A media URL must be a string.')
  }
  const url = value.trim()
  if (url === '' || url.length > LIMITS.urlLength) {
    throw new StateError('invalid_url', 'The media URL is empty or too long.')
  }
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new StateError('invalid_url', 'The media URL is not valid.')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new StateError('invalid_url', 'The media URL must use http or https.')
  }
  if (parsed.username !== '' || parsed.password !== '') {
    throw new StateError('invalid_url', 'Credentials are not allowed in a media URL.')
  }
  return url
}

function readAppearanceValue(key, value) {
  const range = LIMITS[key]
  if (!Number.isInteger(value) || value < range.min || value > range.max) {
    throw new StateError(
      'invalid_appearance',
      `${key} must be an integer from ${range.min} to ${range.max}.`,
    )
  }
  return value
}

function normalizeAppearance(raw, fallback = DEFAULT_APPEARANCE) {
  if (raw === undefined) return { ...fallback }
  if (!isPlainObject(raw)) {
    throw new StateError('invalid_appearance', 'appearance must be an object.')
  }
  for (const key of Object.keys(raw)) {
    if (key !== 'scrim' && key !== 'blur') {
      throw new StateError('invalid_appearance', `Unknown appearance field "${key}".`)
    }
  }
  return {
    scrim: raw.scrim === undefined ? fallback.scrim : readAppearanceValue('scrim', raw.scrim),
    blur: raw.blur === undefined ? fallback.blur : readAppearanceValue('blur', raw.blur),
  }
}

function normalizeCoverage(raw, fallback = DEFAULT_COVERAGE) {
  if (raw === undefined) return { ...fallback }
  if (!isPlainObject(raw)) {
    throw new StateError('invalid_coverage', 'coverage must be an object.')
  }
  for (const key of Object.keys(raw)) {
    if (key !== 'conversation' && key !== 'leftSidebar') {
      throw new StateError('invalid_coverage', `Unknown coverage field "${key}".`)
    }
  }
  const next = { ...fallback }
  for (const key of ['conversation', 'leftSidebar']) {
    if (raw[key] === undefined) continue
    if (typeof raw[key] !== 'boolean') {
      throw new StateError('invalid_coverage', `${key} must be a boolean.`)
    }
    next[key] = raw[key]
  }
  return next
}

/** Validate one source object. File sources can only come from commitUpload. */
export function normalizeSource(raw, { allowFile = false } = {}) {
  if (!isPlainObject(raw)) {
    throw new StateError('invalid_source', 'source must be an object.')
  }
  if (raw.kind === 'none') return { kind: 'none' }
  if (raw.kind === 'url') {
    if (raw.type !== 'image' && raw.type !== 'video') {
      throw new StateError('invalid_source', 'A linked source must be an image or a video.')
    }
    return { kind: 'url', type: raw.type, url: cleanHttpUrl(raw.url) }
  }
  if (raw.kind === 'file') {
    if (!allowFile) {
      throw new StateError('invalid_source', 'File sources are created by uploads only.')
    }
    if (raw.type !== 'image' && raw.type !== 'video') {
      throw new StateError('invalid_source', 'An uploaded source must be an image or a video.')
    }
    if (!isMediaId(raw.mediaId)) {
      throw new StateError('invalid_source', 'The uploaded media id is not valid.')
    }
    if (!MEDIA_EXTENSIONS_BY_TYPE[raw.type].includes(raw.ext)) {
      throw new StateError('invalid_source', 'The uploaded media extension does not match its kind.')
    }
    const source = { kind: 'file', type: raw.type, mediaId: raw.mediaId, ext: raw.ext }
    const label = sanitizeLabel(raw.label)
    if (label !== undefined) source.label = label
    return source
  }
  throw new StateError('invalid_source', 'Unknown media source kind.')
}

/** Validate a state read from state.json. */
export function normalizeStoredState(raw) {
  try {
    if (!isPlainObject(raw)) throw new Error('Stored state must be an object.')
    if (raw.version !== STATE_VERSION) throw new Error('Unsupported stored state version.')
    if (typeof raw.enabled !== 'boolean') throw new Error('Stored enabled flag must be a boolean.')
    const source = normalizeSource(raw.source, { allowFile: true })
    const appearance = normalizeAppearance(raw.appearance, DEFAULT_APPEARANCE)
    const coverage = normalizeCoverage(raw.coverage, DEFAULT_COVERAGE)
    return {
      version: STATE_VERSION,
      enabled: source.kind === 'none' ? false : raw.enabled,
      source,
      appearance,
      coverage,
    }
  } catch (error) {
    if (error instanceof StateError) {
      throw new StateError('invalid_state', error.message, 500)
    }
    throw new StateError('invalid_state', error instanceof Error ? error.message : 'Invalid stored state.', 500)
  }
}

/** Apply one client patch to a validated client state and return the next state. */
export function applyPatch(current, patch) {
  if (!isPlainObject(patch)) {
    throw new StateError('invalid_patch', 'The patch must be a JSON object.')
  }
  for (const key of Object.keys(patch)) {
    if (key !== 'enabled' && key !== 'appearance' && key !== 'source' && key !== 'coverage') {
      throw new StateError('invalid_patch', `Unknown patch field "${key}".`)
    }
  }
  const next = clone(current)
  if (Object.prototype.hasOwnProperty.call(patch, 'enabled')) {
    if (typeof patch.enabled !== 'boolean') {
      throw new StateError('invalid_patch', 'enabled must be a boolean.')
    }
    next.enabled = patch.enabled
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'appearance')) {
    next.appearance = normalizeAppearance(patch.appearance, next.appearance)
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'coverage')) {
    next.coverage = normalizeCoverage(patch.coverage, next.coverage)
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'source')) {
    next.source = normalizeSource(patch.source, { allowFile: false })
  }
  if (next.source.kind === 'none') next.enabled = false
  return next
}

/** Resolve a request Content-Type to the stored media kind and extension. */
export function mediaDescriptorForMime(mime) {
  if (typeof mime !== 'string') return null
  const entry = MEDIA_BY_MIME[mime.split(';')[0].trim().toLowerCase()]
  if (entry === undefined) return null
  return { type: entry.type, ext: entry.ext }
}

/** Resolve a stored extension to its response MIME type. */
export function mediaMimeForExtension(ext) {
  return MEDIA_BY_EXT[ext]?.mime
}
