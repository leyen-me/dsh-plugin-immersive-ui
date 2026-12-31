import test from 'node:test'
import assert from 'node:assert/strict'
import {
  StateError,
  applyPatch,
  cleanHttpUrl,
  defaultState,
  mediaDescriptorForMime,
  mediaMimeForExtension,
  normalizeSource,
  normalizeStoredState,
  sanitizeLabel,
} from '../src/state.js'

test('default state is independent per call', () => {
  const first = defaultState()
  first.appearance.scrim = 99
  first.coverage.leftSidebar = true
  assert.equal(first.enabled, false)
  assert.deepEqual(first.source, { kind: 'none' })
  assert.equal(defaultState().appearance.scrim, 30)
  assert.equal(defaultState().appearance.blur, 4)
  assert.deepEqual(defaultState().coverage, { conversation: true, leftSidebar: false })
})

test('stored state accepts complete state and normalizes a missing source', () => {
  const state = normalizeStoredState({
    version: 1,
    enabled: true,
    source: { kind: 'none' },
    appearance: { scrim: 40, blur: 8 },
  })
  assert.deepEqual(state, {
    version: 1,
    enabled: false,
    source: { kind: 'none' },
    appearance: { scrim: 40, blur: 8 },
    coverage: { conversation: true, leftSidebar: false },
  })
  assert.deepEqual(normalizeStoredState({
    version: 1,
    enabled: true,
    source: {
      kind: 'file',
      type: 'image',
      mediaId: '00000000-0000-4000-8000-000000000001',
      ext: 'png',
      label: '  holiday.png  ',
      extra: 'ignored',
    },
    appearance: { scrim: 0, blur: 24 },
  }).source, {
    kind: 'file',
    type: 'image',
    mediaId: '00000000-0000-4000-8000-000000000001',
    ext: 'png',
    label: 'holiday.png',
  })
})

test('stored state rejects bad versions, ranges and sources', () => {
  assert.throws(() => normalizeStoredState({ ...defaultState(), version: 2 }), StateError)
  assert.throws(() => normalizeStoredState({ ...defaultState(), enabled: 'yes' }), StateError)
  assert.throws(
    () => normalizeStoredState({ ...defaultState(), appearance: { scrim: 91, blur: 0 } }),
    StateError,
  )
  assert.throws(
    () => normalizeStoredState({
      ...defaultState(),
      source: { kind: 'file', type: 'image', mediaId: '../secret', ext: 'png' },
    }),
    StateError,
  )
  assert.throws(
    () => normalizeStoredState({
      ...defaultState(),
      source: { kind: 'file', type: 'video', mediaId: '00000000-0000-4000-8000-000000000001', ext: 'png' },
    }),
    StateError,
  )
})

test('patch merges appearance, enables links and disables empty sources', () => {
  const base = defaultState()
  const first = applyPatch(base, {
    appearance: { scrim: 64 },
    source: { kind: 'url', type: 'video', url: ' https://example.com/clip.mp4 ' },
    enabled: true,
  })
  assert.deepEqual(first, {
    version: 1,
    enabled: true,
    source: { kind: 'url', type: 'video', url: 'https://example.com/clip.mp4' },
    appearance: { scrim: 64, blur: 4 },
    coverage: { conversation: true, leftSidebar: false },
  })
  assert.deepEqual(base.appearance, { scrim: 30, blur: 4 })
  const second = applyPatch(first, { appearance: { blur: 16 } })
  assert.deepEqual(second.appearance, { scrim: 64, blur: 16 })
  assert.equal(second.enabled, true)
  const cleared = applyPatch(second, { source: { kind: 'none' } })
  assert.equal(cleared.enabled, false)
})

test('patch rejects unknown fields, file sources and invalid values', () => {
  const base = defaultState()
  assert.throws(() => applyPatch(base, { mystery: true }), StateError)
  assert.throws(() => applyPatch(base, { enabled: 1 }), StateError)
  assert.throws(() => applyPatch(base, { appearance: { blur: 25 } }), StateError)
  assert.throws(() => applyPatch(base, { appearance: { glow: 1 } }), StateError)
  assert.throws(() => applyPatch(base, { coverage: { rightSidebar: true } }), StateError)
  assert.throws(() => applyPatch(base, { coverage: { leftSidebar: 'yes' } }), StateError)
  assert.throws(() => applyPatch(base, { coverage: null }), StateError)
  assert.throws(
    () => applyPatch(base, {
      source: {
        kind: 'file',
        type: 'image',
        mediaId: '00000000-0000-4000-8000-000000000001',
        ext: 'png',
      },
    }),
    StateError,
  )
  assert.throws(
    () => applyPatch(base, { source: { kind: 'url', type: 'image', url: 'data:image/png;base64,AAAA' } }),
    StateError,
  )
  assert.throws(() => applyPatch(base, { source: { kind: 'url', type: 'image', url: 'https://user:pass@example.com/a.png' } }), StateError)
})

test('coverage defaults to the conversation and accepts independent sidebar choice', () => {
  const base = defaultState()
  assert.deepEqual(normalizeStoredState({
    version: 1,
    enabled: false,
    source: { kind: 'none' },
    appearance: { scrim: 30, blur: 4 },
  }).coverage, { conversation: true, leftSidebar: false })
  assert.deepEqual(normalizeStoredState({
    ...base,
    coverage: { leftSidebar: true },
  }).coverage, { conversation: true, leftSidebar: true })

  const sidebarOnly = applyPatch(base, { coverage: { conversation: false, leftSidebar: true } })
  assert.deepEqual(sidebarOnly.coverage, { conversation: false, leftSidebar: true })
  const both = applyPatch(sidebarOnly, { coverage: { conversation: true } })
  assert.deepEqual(both.coverage, { conversation: true, leftSidebar: true })
  const conversationOnly = applyPatch(both, { coverage: { leftSidebar: false } })
  assert.deepEqual(conversationOnly.coverage, { conversation: true, leftSidebar: false })
})

test('URL validation accepts only bounded http(s) URLs', () => {
  assert.equal(cleanHttpUrl('https://example.com/a.png?x=1'), 'https://example.com/a.png?x=1')
  assert.equal(cleanHttpUrl('http://example.com/a.mp4'), 'http://example.com/a.mp4')
  assert.throws(() => cleanHttpUrl('ftp://example.com/a.png'), StateError)
  assert.throws(() => cleanHttpUrl('javascript:alert(1)'), StateError)
  assert.throws(() => cleanHttpUrl('https://example.com/' + 'a'.repeat(2100)), StateError)
  assert.throws(() => cleanHttpUrl('not a url'), StateError)
})

test('file source validation and labels are defensive', () => {
  const source = normalizeSource({
    kind: 'file',
    type: 'video',
    mediaId: '00000000-0000-4000-8000-000000000002',
    ext: 'mp4',
    label: 'folder/line\nbreak.mp4',
  }, { allowFile: true })
  assert.equal(source.label, 'linebreak.mp4')
  assert.equal(sanitizeLabel('C:\\Users\\me\\clip.mp4'), 'clip.mp4')
  assert.equal(sanitizeLabel('   '), undefined)
  assert.equal(sanitizeLabel('a'.repeat(300)).length, 160)
  assert.equal(normalizeSource({ kind: 'none' }).kind, 'none')
})

test('media descriptors map MIME and extension consistently', () => {
  assert.deepEqual(mediaDescriptorForMime('IMAGE/PNG'), { type: 'image', ext: 'png' })
  assert.deepEqual(mediaDescriptorForMime('video/webm; codecs=vp9'), { type: 'video', ext: 'webm' })
  assert.equal(mediaDescriptorForMime('image/svg+xml'), null)
  assert.equal(mediaMimeForExtension('ogv'), 'video/ogg')
  assert.equal(mediaMimeForExtension('html'), undefined)
})
