import test from 'node:test'
import assert from 'node:assert/strict'
import {
  parseExpressiveTokens,
  autoEnhanceScript,
  filterAndGroupGenerations,
  encodeWavFromMonoSamples,
  renderProceduralSoundEffect,
  splitAudioBufferIntoStems,
  type StudioGenerationItem,
} from './voice-studio-utils'

test('parseExpressiveTokens separates bracket, angle, and plain text segments', () => {
  const segs = parseExpressiveTokens('[soft] I knew you would return. <whisper>Stay quiet.</whisper>')
  assert.equal(segs.length, 5)
  assert.deepEqual(segs[0], { kind: 'tag', value: '[soft]' })
  assert.deepEqual(segs[1], { kind: 'text', value: ' I knew you would return. ' })
  assert.deepEqual(segs[2], { kind: 'tag', value: '<whisper>' })
  assert.deepEqual(segs[3], { kind: 'text', value: 'Stay quiet.' })
  assert.deepEqual(segs[4], { kind: 'tag', value: '</whisper>' })
})

test('autoEnhanceScript adds subtle cues only when none exist', () => {
  const plain = 'Welcome back to Pictura. Every sound is crafted cleanly. Start creating today.'
  const enhanced = autoEnhanceScript(plain)
  assert.ok(enhanced.includes('[soft]'))
  assert.ok(enhanced.includes('[pause]'))
  assert.ok(enhanced.includes('[emphasis]'))

  const alreadyTagged = '[whisper] Keep this secret.'
  assert.equal(autoEnhanceScript(alreadyTagged), alreadyTagged)
})

test('filterAndGroupGenerations filters by query/type/source and groups cleanly by date', () => {
  const now = new Date(2026, 11, 8, 13, 30).getTime()
  const earlier = new Date(2026, 6, 31, 14, 4).getTime()
  const items: StudioGenerationItem[] = [
    {
      id: '1',
      type: 'tts',
      source: 'studio',
      text: '[soft] Hello from Lagos',
      voiceName: 'Kofi Mensah',
      voiceAvatar: '/images/voice/voice_portrait_black_man_1796638252438.jpg',
      model: 'S3 Pro',
      format: 'mp3',
      provider: 'pictura-voice',
      createdAt: '12-08 13:20',
      timestamp: now - 600_000,
      savedToAssets: true,
    },
    {
      id: '2',
      type: 'sfx',
      source: 'studio',
      text: 'Rain on studio glass',
      voiceName: 'Pictura SFX',
      voiceAvatar: '',
      model: 'SFX Studio',
      format: 'wav',
      provider: 'studio-dsp',
      createdAt: '07-31 14:04',
      timestamp: earlier,
      savedToAssets: false,
    },
  ]

  const allGroups = filterAndGroupGenerations(items, '', 'all', 'all', now)
  assert.equal(allGroups.length, 2)
  assert.equal(allGroups[0].label, 'Today')
  assert.equal(allGroups[1].label, 'Jul 31')

  const savedOnly = filterAndGroupGenerations(items, 'lagos', 'tts', 'saved', now)
  assert.equal(savedOnly.length, 1)
  assert.equal(savedOnly[0].items[0].id, '1')
})

test('encodeWavFromMonoSamples writes valid RIFF/WAVE header and sample payload', () => {
  const samples = new Float32Array([0, 0.5, -0.5, 0.25])
  const wav = encodeWavFromMonoSamples(samples, 22050)
  assert.equal(wav.byteLength, 44 + samples.length * 2)
  assert.equal(String.fromCharCode(wav[0], wav[1], wav[2], wav[3]), 'RIFF')
  assert.equal(String.fromCharCode(wav[8], wav[9], wav[10], wav[11]), 'WAVE')
})

test('renderProceduralSoundEffect and splitAudioBufferIntoStems produce bounded audio buffers', () => {
  const fx = renderProceduralSoundEffect('Rain and distant thunder', 3, 22050)
  assert.equal(fx.length, 3 * 22050)
  for (let i = 0; i < fx.length; i++) {
    assert.ok(fx[i] >= -1 && fx[i] <= 1)
  }

  const { vocals, instrumental } = splitAudioBufferIntoStems(fx, 22050)
  assert.equal(vocals.length, fx.length)
  assert.equal(instrumental.length, fx.length)
})
