import test from 'node:test'
import assert from 'node:assert/strict'
import { parseRange } from '../src/range.js'

test('absent, empty and non-byte ranges are ignored', () => {
  assert.equal(parseRange(undefined, 100), null)
  assert.equal(parseRange('', 100), null)
  assert.equal(parseRange('items=0-1', 100), null)
  assert.equal(parseRange('bytes=0-1, 5-6', 100), null)
})

test('single byte ranges are parsed and clamped', () => {
  assert.deepEqual(parseRange('bytes=0-9', 100), { start: 0, end: 9 })
  assert.deepEqual(parseRange('bytes=10-', 100), { start: 10, end: 99 })
  assert.deepEqual(parseRange('bytes=-10', 100), { start: 90, end: 99 })
  assert.deepEqual(parseRange('bytes=0-999', 100), { start: 0, end: 99 })
  assert.deepEqual(parseRange('bytes=-999', 100), { start: 0, end: 99 })
  assert.deepEqual(parseRange('BYTES=2-2', 3), { start: 2, end: 2 })
})

test('unsatisfiable and malformed ranges are invalid', () => {
  for (const value of [
    'bytes=-',
    'bytes=abc-def',
    'bytes=100-101',
    'bytes=20-10',
    'bytes=-0',
    'bytes=0-1',
  ]) {
    const size = value === 'bytes=0-1' ? 0 : 100
    assert.deepEqual(parseRange(value, size), { invalid: true }, value)
  }
})
