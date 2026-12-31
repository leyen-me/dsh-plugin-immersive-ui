/** Shared identifiers, limits and media types for the Host half. */

export const PACKAGE_NAME = 'dsh-plugin-immersive-ui'
export const PLUGIN_ID = 'immersive-ui'
export const API_PREFIX = '/plugins/immersive-ui'
export const CLIENT_HEADER = 'x-dsh-immersive-ui'
export const CLIENT_HEADER_VALUE = '1'

export const MAX_UPLOAD_BYTES = 128 * 1024 * 1024
export const MAX_JSON_BYTES = 64 * 1024

/** MIME type -> storage extension and kind. Keep in sync with client.js. */
export const MEDIA_BY_MIME = Object.freeze({
  'image/png': Object.freeze({ type: 'image', ext: 'png' }),
  'image/jpeg': Object.freeze({ type: 'image', ext: 'jpg' }),
  'image/webp': Object.freeze({ type: 'image', ext: 'webp' }),
  'image/gif': Object.freeze({ type: 'image', ext: 'gif' }),
  'image/avif': Object.freeze({ type: 'image', ext: 'avif' }),
  'video/mp4': Object.freeze({ type: 'video', ext: 'mp4' }),
  'video/webm': Object.freeze({ type: 'video', ext: 'webm' }),
  'video/ogg': Object.freeze({ type: 'video', ext: 'ogv' }),
})

/** Storage extension -> MIME type and kind. */
export const MEDIA_BY_EXT = Object.freeze({
  png: Object.freeze({ type: 'image', mime: 'image/png' }),
  jpg: Object.freeze({ type: 'image', mime: 'image/jpeg' }),
  webp: Object.freeze({ type: 'image', mime: 'image/webp' }),
  gif: Object.freeze({ type: 'image', mime: 'image/gif' }),
  avif: Object.freeze({ type: 'image', mime: 'image/avif' }),
  mp4: Object.freeze({ type: 'video', mime: 'video/mp4' }),
  webm: Object.freeze({ type: 'video', mime: 'video/webm' }),
  ogv: Object.freeze({ type: 'video', mime: 'video/ogg' }),
})

export const MEDIA_EXTENSIONS_BY_TYPE = Object.freeze({
  image: Object.freeze(['png', 'jpg', 'webp', 'gif', 'avif']),
  video: Object.freeze(['mp4', 'webm', 'ogv']),
})
