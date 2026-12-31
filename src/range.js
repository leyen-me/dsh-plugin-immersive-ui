/** Single-range HTTP byte-range parsing for local media responses. */

/**
 * Parse one `Range: bytes=...` header.
 * @param {string | undefined} header - the incoming Range header.
 * @param {number} size - the complete file size in bytes.
 * @returns {{start: number, end: number} | {invalid: true} | null} a byte range, an invalid marker, or null to ignore the header.
 */
export function parseRange(header, size) {
  if (typeof header !== 'string' || header.trim() === '') return null
  const text = header.trim()
  if (!text.toLowerCase().startsWith('bytes=')) return null
  const spec = text.slice(6).trim()
  if (spec === '' || spec.includes(',')) return null
  const match = /^(\d*)-(\d*)$/.exec(spec)
  if (match === null) return { invalid: true }
  const [, rawStart, rawEnd] = match
  if (rawStart === '' && rawEnd === '') return { invalid: true }
  if (size <= 0) return { invalid: true }
  if (rawStart === '') {
    const suffix = Number(rawEnd)
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return { invalid: true }
    return { start: Math.max(0, size - suffix), end: size - 1 }
  }
  const start = Number(rawStart)
  if (!Number.isSafeInteger(start) || start >= size) return { invalid: true }
  if (rawEnd === '') return { start, end: size - 1 }
  const requestedEnd = Number(rawEnd)
  if (!Number.isSafeInteger(requestedEnd) || requestedEnd < start) return { invalid: true }
  return { start, end: Math.min(requestedEnd, size - 1) }
}
