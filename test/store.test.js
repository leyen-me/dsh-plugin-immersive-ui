import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ImmersiveStore } from '../src/store.js'
import { defaultState } from '../src/state.js'

const IMAGE_ID = '00000000-0000-4000-8000-000000000001'
const VIDEO_ID = '00000000-0000-4000-8000-000000000002'

function tempStore(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-immersive-ui-store-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return { dir, store: new ImmersiveStore({ dataDir: dir }).init() }
}

function writeMedia(store, id, ext, bytes = 'media') {
  const file = path.join(store.mediaDir, `${id}.${ext}`)
  fs.writeFileSync(file, bytes)
  return file
}

test('store starts with defaults and persists patches', (t) => {
  const { store } = tempStore(t)
  assert.deepEqual(store.getState(), defaultState())
  assert.equal(fs.existsSync(store.stateFile), false)

  return store.applyPatch({ appearance: { scrim: 52 } }).then((state) => {
    assert.equal(state.appearance.scrim, 52)
    assert.equal(state.appearance.blur, 4)
    const stored = JSON.parse(fs.readFileSync(store.stateFile, 'utf8'))
    assert.equal(stored.appearance.scrim, 52)
    const reopened = new ImmersiveStore({ dataDir: store.dataDir }).init()
    assert.deepEqual(reopened.getState(), state)
  })
})

test('upload commits, enables, and replaces the previous media file', async (t) => {
  const { store } = tempStore(t)
  const firstFile = writeMedia(store, IMAGE_ID, 'png', 'first')
  const first = await store.commitUpload({
    kind: 'file',
    type: 'image',
    mediaId: IMAGE_ID,
    ext: 'png',
    label: 'one.png',
  })
  assert.equal(first.enabled, true)
  assert.deepEqual(first.source, {
    kind: 'file',
    type: 'image',
    mediaId: IMAGE_ID,
    ext: 'png',
    label: 'one.png',
  })
  assert.equal(fs.existsSync(firstFile), true)

  const secondFile = writeMedia(store, VIDEO_ID, 'mp4', 'second')
  const second = await store.commitUpload({
    kind: 'file',
    type: 'video',
    mediaId: VIDEO_ID,
    ext: 'mp4',
  })
  assert.equal(second.source.type, 'video')
  assert.equal(fs.existsSync(firstFile), false)
  assert.equal(fs.existsSync(secondFile), true)

  const cleared = await store.applyPatch({ source: { kind: 'none' } })
  assert.equal(cleared.enabled, false)
  assert.equal(fs.existsSync(secondFile), false)
})

test('a URL source replaces uploaded media and cleans it up', async (t) => {
  const { store } = tempStore(t)
  const file = writeMedia(store, IMAGE_ID, 'webp', 'image')
  await store.commitUpload({ kind: 'file', type: 'image', mediaId: IMAGE_ID, ext: 'webp' })
  const state = await store.applyPatch({
    source: { kind: 'url', type: 'image', url: 'https://example.com/paper.webp' },
  })
  assert.equal(state.source.kind, 'url')
  assert.equal(state.enabled, true)
  assert.equal(fs.existsSync(file), false)
})

test('upload commit rejects a missing file and preserves state', async (t) => {
  const { store } = tempStore(t)
  const before = store.getState()
  await assert.rejects(
    store.commitUpload({ kind: 'file', type: 'image', mediaId: IMAGE_ID, ext: 'png' }),
    /missing/i,
  )
  assert.deepEqual(store.getState(), before)
})

test('invalid or missing media on load falls back to defaults', (t) => {
  const { dir } = tempStore(t)
  fs.writeFileSync(path.join(dir, 'state.json'), '{ not json')
  assert.deepEqual(new ImmersiveStore({ dataDir: dir }).init().getState(), defaultState())

  fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify({
    version: 1,
    enabled: true,
    source: { kind: 'file', type: 'image', mediaId: IMAGE_ID, ext: 'png' },
    appearance: { scrim: 10, blur: 2 },
  }))
  assert.deepEqual(new ImmersiveStore({ dataDir: dir }).init().getState(), defaultState())
})

test('init removes stale temporary files but keeps ordinary media', (t) => {
  const { dir, store } = tempStore(t)
  const staleState = path.join(dir, '.state-1234-abcd.tmp')
  const staleUpload = path.join(store.mediaDir, `.upload-${IMAGE_ID}.part`)
  const media = writeMedia(store, IMAGE_ID, 'png', 'keep me')
  fs.writeFileSync(staleState, 'partial')
  fs.writeFileSync(staleUpload, 'partial')

  new ImmersiveStore({ dataDir: dir }).init()
  assert.equal(fs.existsSync(staleState), false)
  assert.equal(fs.existsSync(staleUpload), false)
  assert.equal(fs.existsSync(media), true)
})

test('concurrent patches are serialized in call order', async (t) => {
  const { store } = tempStore(t)
  await Promise.all([
    store.applyPatch({ appearance: { scrim: 10 } }),
    store.applyPatch({ appearance: { blur: 12 } }),
    store.applyPatch({ appearance: { scrim: 20 } }),
  ])
  const state = store.getState()
  assert.equal(state.appearance.scrim, 20)
  assert.equal(state.appearance.blur, 12)
})
