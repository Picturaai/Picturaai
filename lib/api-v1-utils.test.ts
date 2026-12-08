import test from 'node:test'
import assert from 'node:assert/strict'
import {
  API_V1_MODELS,
  applyStyleToPrompt,
  enhancePromptFallback,
  getCreditCost,
  getModelCreditCost,
  getModelUsdCost,
  normalizeGenerateResponse,
  parseBearerApiKey,
  parseImageDimensions,
  validateBatchPrompts,
  validateSafeImageUrl,
  validateScaleFactor,
} from './api-v1-utils'

test('parseBearerApiKey extracts valid tokens and rejects malformed headers', () => {
  assert.equal(parseBearerApiKey('Bearer pic_abc123'), 'pic_abc123')
  assert.equal(parseBearerApiKey('bearer   pic_spaced_key  '), 'pic_spaced_key')
  assert.equal(parseBearerApiKey('Bearer '), null)
  assert.equal(parseBearerApiKey('Basic dXNlcjpwYXNz'), null)
  assert.equal(parseBearerApiKey(null), null)
  assert.equal(parseBearerApiKey(''), null)
})

test('parseImageDimensions supports both size strings and numeric width/height', () => {
  const def = parseImageDimensions({})
  assert.deepEqual(def, { ok: true, width: 1024, height: 1024, size: '1024x1024' })

  const bySize = parseImageDimensions({ size: '1280x720' })
  assert.deepEqual(bySize, { ok: true, width: 1280, height: 720, size: '1280x720' })

  const byWidthHeight = parseImageDimensions({ width: 768, height: 1344 })
  assert.deepEqual(byWidthHeight, { ok: true, width: 768, height: 1344, size: '768x1344' })

  const tooSmall = parseImageDimensions({ width: 100, height: 1024 })
  assert.equal(tooSmall.ok, false)

  const tooLarge = parseImageDimensions({ size: '4096x4096' })
  assert.equal(tooLarge.ok, false)

  const invalidFormat = parseImageDimensions({ size: 'wide' })
  assert.equal(invalidFormat.ok, false)
})

test('validateSafeImageUrl allows safe public URLs and image data URIs while blocking private/local targets', () => {
  const okHttps = validateSafeImageUrl('https://cdn.example.com/photo.png')
  assert.equal(okHttps.ok, true)
  if (okHttps.ok) assert.equal(okHttps.isDataUrl, false)

  const okData = validateSafeImageUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB')
  assert.equal(okData.ok, true)
  if (okData.ok) assert.equal(okData.isDataUrl, true)

  const blockedInputs = [
    'http://localhost:3000/secret',
    'http://127.0.0.1/admin',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.5/internal.png',
    'http://192.168.1.10/cam.jpg',
    'http://172.16.0.1/private.png',
    'http://[::1]:8080/a.png',
    'http://metadata.google.internal/computeMetadata/v1/',
    'file:///etc/passwd',
    'javascript:alert(1)',
    'data:text/html;base64,PHNjcmlwdD4=',
    'https://user:pass@example.com/a.png',
    '',
  ]

  for (const bad of blockedInputs) {
    const res = validateSafeImageUrl(bad)
    assert.equal(res.ok, false, `Expected URL to be blocked: ${bad}`)
  }
})

test('validateBatchPrompts enforces bounds and non-empty strings', () => {
  const valid = validateBatchPrompts(['  Sunset over cliffs  ', 'Minimalist chair'], 10)
  assert.deepEqual(valid, {
    ok: true,
    prompts: ['Sunset over cliffs', 'Minimalist chair'],
  })

  assert.equal(validateBatchPrompts([], 10).ok, false)
  assert.equal(validateBatchPrompts(['a', ''], 10).ok, false)
  assert.equal(validateBatchPrompts(['a', 'b', 'c'], 2).ok, false)
  assert.equal(validateBatchPrompts('not-an-array', 10).ok, false)
})

test('validateScaleFactor accepts integer 2-4 and defaults to 2', () => {
  assert.deepEqual(validateScaleFactor(undefined), { ok: true, scale: 2 })
  assert.deepEqual(validateScaleFactor(4), { ok: true, scale: 4 })
  assert.equal(validateScaleFactor(1).ok, false)
  assert.equal(validateScaleFactor(5).ok, false)
  assert.equal(validateScaleFactor(2.5).ok, false)
  assert.equal(validateScaleFactor('abc').ok, false)
})

test('getModelCreditCost and getCreditCost enforce pi-1.0=₦1, pi-1.5-turbo=₦3, and audio=₦5 accurately', () => {
  assert.equal(getModelCreditCost('pi-1.0', 'NGN', 1), 1)
  assert.equal(getModelCreditCost('pi-1.5-turbo', 'NGN', 1), 3)
  assert.equal(getModelCreditCost('pi-1.5-turbo', 'NGN', 2), 6)
  assert.equal(getModelCreditCost('picturasound-v1', 'NGN', 1), 5)
  assert.equal(getModelCreditCost('s3-pro', 'NGN', 1), 5)
  assert.equal(getCreditCost('NGN', 1), 1)
  assert.equal(getCreditCost('NGN', 3), 3)
  assert.equal(getModelCreditCost('pi-1.0', 'USD', 1), 0.0006)
  assert.equal(getModelCreditCost('pi-1.5-turbo', 'USD', 1), 0.0019)
  assert.equal(getModelCreditCost('picturasound-v1', 'USD', 1), 0.0032)
  assert.ok(getModelUsdCost('pi-1.5-turbo', 1) > getModelUsdCost('pi-1.0', 1))
  assert.ok(getModelUsdCost('picturasound-v1', 1) > getModelUsdCost('pi-1.5-turbo', 1))
})

test('applyStyleToPrompt appends presets without duplicating and supports negative prompts', () => {
  const styled = applyStyleToPrompt('A quiet library', 'watercolor', 'blurry text')
  assert.ok(styled.includes('A quiet library'))
  assert.ok(styled.includes('watercolor painting'))
  assert.ok(styled.includes('Avoid: blurry text'))

  const plain = applyStyleToPrompt('A quiet library', 'none')
  assert.equal(plain, 'A quiet library')
})

test('normalizeGenerateResponse returns unified flat and nested fields for all clients', () => {
  const payload = normalizeGenerateResponse({
    id: 'img_123',
    url: 'https://cdn.picturaai.sbs/img_123.png',
    prompt: 'A brass compass on linen',
    model: 'pi-1.5-turbo',
    width: 1024,
    height: 768,
    creditsUsed: 3,
    creditsRemaining: 23247,
    currency: 'NGN',
    generationTimeMs: 1840,
  })

  assert.equal(payload.success, true)
  assert.equal(payload.url, payload.image_url)
  assert.equal(payload.url, payload.imageUrl)
  assert.equal(payload.url, payload.data.url)
  assert.equal(payload.credits_used, 3)
  assert.equal(payload.usage.credits_remaining, 23247)
  assert.equal(payload.size, '1024x768')
})

test('enhancePromptFallback produces structured prompt and suggestions', () => {
  const res = enhancePromptFallback('A ceramic vase on oak table', 'minimalist')
  assert.ok(res.enhancedPrompt.includes('A ceramic vase on oak table'))
  assert.ok(res.enhancedPrompt.includes('minimalist'))
  assert.equal(res.suggestions.length, 3)
})

test('API_V1_MODELS catalog contains valid unique model definitions with accurate pricing', () => {
  assert.ok(API_V1_MODELS.length >= 4)
  const ids = new Set(API_V1_MODELS.map((m) => m.id))
  assert.equal(ids.size, API_V1_MODELS.length)
  const pi10 = API_V1_MODELS.find((m) => m.id === 'pi-1.0')
  const pi15 = API_V1_MODELS.find((m) => m.id === 'pi-1.5-turbo')
  const sound = API_V1_MODELS.find((m) => m.id === 'picturasound-v1')
  assert.equal(pi10?.creditCost, 1)
  assert.equal(pi15?.creditCost, 3)
  assert.equal(sound?.creditCost, 5)
})
