import test from 'node:test'
import assert from 'node:assert/strict'
import {
  validateTtsPayload,
  buildFishTtsRequest,
  insertEmotionTag,
  validateAudioUpload,
  formatDuration,
  normalizeFishModelsResponse,
  stripEmotionTagsForBrowserSpeech,
  getModelFallbackChain,
  CURATED_VOICE_PERSONAS,
  MAX_AUDIO_UPLOAD_BYTES,
} from './fish-audio'

test('validateTtsPayload rejects empty text and clamps speed/volume safely', () => {
  const empty = validateTtsPayload({ text: '   ' })
  assert.equal(empty.ok, false)

  const valid = validateTtsPayload({
    text: 'Hello Pictura Voice',
    model: 's3-pro',
    format: 'wav',
    speed: 3.5,
    volume: -40,
    referenceId: 'voice_abc_123',
  })
  assert.equal(valid.ok, true)
  if (valid.ok) {
    assert.equal(valid.data.model, 's3-pro')
    assert.equal(valid.data.format, 'wav')
    assert.equal(valid.data.speed, 2.0)
    assert.equal(valid.data.volume, -20)
    assert.equal(valid.data.referenceId, 'voice_abc_123')
  }
})

test('validateTtsPayload sanitizes unknown models and invalid referenceId', () => {
  const res = validateTtsPayload({
    text: 'Testing fallback model',
    model: 'unknown-model',
    referenceId: '../etc/passwd',
  })
  assert.equal(res.ok, true)
  if (res.ok) {
    assert.equal(res.data.model, 's3-pro')
    assert.equal(res.data.referenceId, undefined)
  }
})

test('buildFishTtsRequest puts model in header and Bearer token in Authorization', () => {
  const built = buildFishTtsRequest(
    {
      text: 'Natural voice test',
      referenceId: 'ref_98765',
      model: 's3-pro',
      format: 'mp3',
      speed: 1.05,
      volume: 0,
      latency: 'normal',
    },
    'test-key-123'
  )

  assert.equal(built.url, 'https://api.fish.audio/v1/tts')
  assert.equal(built.headers.Authorization, 'Bearer test-key-123')
  assert.equal(built.headers.model, 's3-pro')
  assert.equal(built.body.reference_id, 'ref_98765')
  assert.equal(built.body.format, 'mp3')
  assert.equal(built.body.normalize, true)
})

test('insertEmotionTag appends or inserts at cursor with clean spacing', () => {
  assert.equal(insertEmotionTag('Hello world', '(excited)'), 'Hello world (excited) ')
  assert.equal(insertEmotionTag('Hello world', '(whisper)', 5), 'Hello (whisper) world')
})

test('validateAudioUpload accepts valid audio and rejects oversized or invalid files', () => {
  const ok = validateAudioUpload({ size: 2048, type: 'audio/mpeg', name: 'my voice.mp3' })
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.equal(ok.data.safeName, 'my_voice.mp3')
  }

  const tooBig = validateAudioUpload({
    size: MAX_AUDIO_UPLOAD_BYTES + 1,
    type: 'audio/wav',
    name: 'huge.wav',
  })
  assert.equal(tooBig.ok, false)

  const badMime = validateAudioUpload({
    size: 512,
    type: 'application/x-msdownload',
    name: 'script.exe',
  })
  assert.equal(badMime.ok, false)
})

test('formatDuration and stripEmotionTagsForBrowserSpeech work deterministically', () => {
  assert.equal(formatDuration(0), '0:00')
  assert.equal(formatDuration(65.9), '1:05')
  assert.equal(formatDuration(-5), '0:00')
  assert.equal(
    stripEmotionTagsForBrowserSpeech('Hello (excited) there (whisper) friend.'),
    'Hello there friend.'
  )
})

test('normalizeFishModelsResponse maps upstream voice items and curated personas all have portraits and distinct studio IDs', () => {
  assert.equal(CURATED_VOICE_PERSONAS.length, 6)
  const seenRefs = new Set<string>()
  for (const persona of CURATED_VOICE_PERSONAS) {
    assert.ok(persona.avatar.startsWith('/images/voice/'))
    assert.ok(persona.referenceId && persona.referenceId.length >= 16)
    assert.ok(!seenRefs.has(persona.referenceId))
    seenRefs.add(persona.referenceId)
  }

  const normalized = normalizeFishModelsResponse({
    items: [
      {
        _id: 'abc12345',
        title: 'Warm Narrator',
        description: 'Clear warm studio narration',
        tags: ['Warm', 'Calm'],
        languages: ['en', 'fr'],
        samples: [{ text: 'Studio narration sample line.', audio: 'https://cdn.example.com/sample.mp3' }],
      },
    ],
  })
  assert.equal(normalized.length, 1)
  assert.equal(normalized[0].referenceId, 'abc12345')
  assert.equal(normalized[0].sampleAudioUrl, 'https://cdn.example.com/sample.mp3')
  assert.equal(normalized[0].source, 'fish-audio')
})

test('getModelFallbackChain prioritizes requested model then free/fallback studio models without duplicates', () => {
  const s3Chain = getModelFallbackChain('s3-pro')
  assert.equal(s3Chain[0], 's3-pro')
  assert.ok(s3Chain.includes('s3-pro-free'))
  assert.ok(s3Chain.includes('s2.1-pro-free'))
  assert.ok(s3Chain.includes('s1'))
  assert.equal(new Set(s3Chain).size, s3Chain.length)

  const s1Chain = getModelFallbackChain('s1')
  assert.equal(s1Chain[0], 's1')
  assert.equal(new Set(s1Chain).size, s1Chain.length)
})


