import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isSafeMediaUrl,
  resolveSafeMediaFilename,
  validateTrackMetadata,
} from './showcase-tracks'

test('isSafeMediaUrl allows trusted relative paths and https URLs while rejecting unsafe schemes or traversal', () => {
  assert.equal(isSafeMediaUrl('/audio/lagos-sunset.mp3'), true)
  assert.equal(isSafeMediaUrl('/images/album-lagos-sunset.jpg'), true)
  assert.equal(isSafeMediaUrl('/api/showcase-tracks/media/audio-123.mp3'), true)
  assert.equal(isSafeMediaUrl('https://cdn.example.com/song.mp3'), true)

  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false)
  assert.equal(isSafeMediaUrl('http://example.com/song.mp3'), false)
  assert.equal(isSafeMediaUrl('/audio/../secret.txt'), false)
  assert.equal(isSafeMediaUrl(''), false)
})

test('resolveSafeMediaFilename confines paths strictly to media directory', () => {
  const valid = resolveSafeMediaFilename('audio-abc123.mp3')
  assert.ok(valid && valid.endsWith('audio-abc123.mp3'))

  assert.equal(resolveSafeMediaFilename('../etc/passwd'), null)
  assert.equal(resolveSafeMediaFilename('audio/nested.mp3'), null)
  assert.equal(resolveSafeMediaFilename('bad-ext.exe'), null)
})

test('validateTrackMetadata validates title, vibe, bpm, and prompt bounds', () => {
  const ok = validateTrackMetadata({
    title: 'Midnight Groove',
    vibe: 'Afrobeats',
    bpm: 112,
    prompt: 'Warm rhythmic Afrobeats groove with soft vocals',
    durationLabel: '0:32',
  })
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.equal(ok.value.bpm, 112)
  }

  const badBpm = validateTrackMetadata({
    title: 'Fast',
    vibe: 'Pop',
    bpm: 999,
    prompt: 'Valid prompt text',
  })
  assert.equal(badBpm.ok, false)

  const badTitle = validateTrackMetadata({
    title: '   ',
    vibe: 'Pop',
    bpm: 100,
    prompt: 'Valid prompt text',
  })
  assert.equal(badTitle.ok, false)
})
