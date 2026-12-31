/** Durable background state and local media files, owned by the Host plugin. */

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  StateError,
  applyPatch,
  cloneState,
  defaultState,
  mediaFileName,
  normalizeSource,
  normalizeStoredState,
} from './state.js'

export class ImmersiveStore {
  constructor({ dataDir, logger = null } = {}) {
    if (typeof dataDir !== 'string' || dataDir.trim() === '') {
      throw new TypeError('dataDir is required')
    }
    this.dataDir = path.resolve(dataDir)
    this.mediaDir = path.join(this.dataDir, 'media')
    this.stateFile = path.join(this.dataDir, 'state.json')
    this.logger = logger
    this.state = defaultState()
    this.writeChain = Promise.resolve()
  }

  /** Create data directories and restore the durable state. */
  init() {
    fs.mkdirSync(this.mediaDir, { recursive: true, mode: 0o700 })
    this.#sweepTransientFiles()
    this.#load()
    return this
  }

  #sweepTransientFiles() {
    const sweep = (directory, pattern) => {
      let entries
      try {
        entries = fs.readdirSync(directory)
      } catch {
        return
      }
      for (const name of entries) {
        if (!pattern.test(name)) continue
        try {
          fs.rmSync(path.join(directory, name), { recursive: true, force: true })
        } catch {
          /* best-effort cleanup of a file from an interrupted operation */
        }
      }
    }
    sweep(this.dataDir, /^\.state-\d+-[0-9a-f]+\.tmp$/)
    sweep(this.mediaDir, /^\.upload-[0-9a-f-]{36}\.part$/)
  }

  #warn(message) {
    try {
      this.logger?.warn?.(message)
    } catch {
      /* logging must never break storage */
    }
  }

  #load() {
    let text
    try {
      text = fs.readFileSync(this.stateFile, 'utf8')
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        this.#warn(`immersive-ui: could not read state.json: ${error?.message ?? String(error)}`)
      }
      return
    }
    try {
      this.state = normalizeStoredState(JSON.parse(text))
    } catch (error) {
      this.#warn(`immersive-ui: state.json is invalid, using defaults: ${error?.message ?? String(error)}`)
      this.state = defaultState()
      return
    }
    if (this.state.source.kind === 'file' && !fs.existsSync(this.mediaPath(this.state.source))) {
      this.#warn('immersive-ui: the stored background file is missing, using defaults')
      this.state = defaultState()
    }
  }

  /** Absolute path of one stored media file. */
  mediaPath(source) {
    return path.join(this.mediaDir, mediaFileName(source))
  }

  getState() {
    return cloneState(this.state)
  }

  /** Apply one patch atomically in the single writer chain. */
  applyPatch(patch) {
    return this.#enqueue(() => {
      const next = applyPatch(this.state, patch)
      this.#persist(next)
      const previous = this.state
      this.state = next
      this.#cleanupMedia(previous, next)
      return cloneState(next)
    })
  }

  /**
   * Make a freshly uploaded file the active background.
   * The caller owns deleting the new file when this method rejects.
   */
  commitUpload(media) {
    return this.#enqueue(() => {
      const source = normalizeSource(media, { allowFile: true })
      if (!fs.existsSync(this.mediaPath(source))) {
        throw new StateError('upload_missing', 'The uploaded file is missing.', 500)
      }
      const next = {
        version: this.state.version,
        enabled: true,
        source,
        appearance: { ...this.state.appearance },
        coverage: { ...this.state.coverage },
      }
      this.#persist(next)
      const previous = this.state
      this.state = next
      this.#cleanupMedia(previous, next)
      return cloneState(next)
    })
  }

  #enqueue(operation) {
    const run = this.writeChain.then(operation, operation)
    this.writeChain = run.then(() => undefined, () => undefined)
    return run
  }

  #persist(next) {
    fs.mkdirSync(this.dataDir, { recursive: true, mode: 0o700 })
    const temporary = path.join(
      this.dataDir,
      `.state-${process.pid}-${crypto.randomBytes(4).toString('hex')}.tmp`,
    )
    try {
      fs.writeFileSync(temporary, `${JSON.stringify(next, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
      fs.renameSync(temporary, this.stateFile)
    } catch (error) {
      try {
        fs.rmSync(temporary, { force: true })
      } catch {
        /* best-effort cleanup */
      }
      throw error
    }
  }

  #cleanupMedia(previous, next) {
    if (previous.source.kind !== 'file') return
    if (
      next.source.kind === 'file'
      && next.source.mediaId === previous.source.mediaId
      && next.source.ext === previous.source.ext
    ) return
    try {
      fs.rmSync(this.mediaPath(previous.source), { force: true })
    } catch (error) {
      this.#warn(`immersive-ui: could not remove an old background file: ${error?.message ?? String(error)}`)
    }
  }
}
