import test from 'node:test'
import assert from 'node:assert/strict'
import { getActiveLyricIndex, formatMediaTime, clampSeekTime } from './media'

const sampleLines = [
  { time: 2.0 },
  { time: 9.5 },
  { time: 17.0 },
  { time: 33.5 },
]

test('getActiveLyricIndex returns -1 before first lyric or on empty input', () => {
  assert.equal(getActiveLyricIndex([], 5), -1)
  assert.equal(getActiveLyricIndex(sampleLines, -1), -1)
  assert.equal(getActiveLyricIndex(sampleLines, Number.NaN), -1)
  assert.equal(getActiveLyricIndex(sampleLines, 0.5), -1)
})

test('getActiveLyricIndex selects the latest started line with 150ms lead tolerance', () => {
  assert.equal(getActiveLyricIndex(sampleLines, 1.9), 0)
  assert.equal(getActiveLyricIndex(sampleLines, 2.0), 0)
  assert.equal(getActiveLyricIndex(sampleLines, 9.4), 1)
  assert.equal(getActiveLyricIndex(sampleLines, 16.5), 1)
  assert.equal(getActiveLyricIndex(sampleLines, 17.2), 2)
  assert.equal(getActiveLyricIndex(sampleLines, 45.0), 3)
})

test('formatMediaTime and clampSeekTime handle track boundaries cleanly', () => {
  assert.equal(formatMediaTime(47.04), '0:47')
  assert.equal(clampSeekTime(-4, 47), 0)
  assert.equal(clampSeekTime(60, 47), 47)
})
