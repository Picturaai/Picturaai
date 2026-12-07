import test from 'node:test'
import assert from 'node:assert/strict'
import {
  API_ENDPOINTS,
  API_ERROR_CODES,
  ASPECT_RATIO_PRESETS,
  MODEL_DOCS,
  STYLE_PRESET_DOCS,
  buildEndpointSnippet,
  buildModelSnippet,
  buildPlaygroundSnippet,
  getRegisteredApiModelIds,
} from './api-docs-data'

test('every registered API v1 model has a complete documentation entry', () => {
  const registered = getRegisteredApiModelIds()
  const documented = MODEL_DOCS.map((m) => m.id)

  for (const id of registered) {
    assert.ok(documented.includes(id), `Expected model "${id}" to be documented in MODEL_DOCS`)
  }

  for (const doc of MODEL_DOCS) {
    assert.ok(doc.name.length > 0)
    assert.ok(doc.overview.length > 20)
    assert.ok(doc.bestFor.length >= 2)
    assert.ok(doc.parameters.length >= 2)
  }
})

test('aspect ratio presets stay within valid API dimension bounds (256-2048)', () => {
  for (const preset of ASPECT_RATIO_PRESETS) {
    assert.ok(preset.width >= 256 && preset.width <= 2048, `${preset.id} width out of bounds`)
    assert.ok(preset.height >= 256 && preset.height <= 2048, `${preset.id} height out of bounds`)
  }
})

test('buildModelSnippet targets the right endpoint per modality across languages', () => {
  const imgNext = buildModelSnippet('pi-1.5-turbo', 'nextjs')
  assert.match(imgNext, /\/api\/v1\/generate/)
  assert.match(imgNext, /"pi-1\.5-turbo"/)
  assert.match(imgNext, /NextResponse/)

  const audioCurl = buildModelSnippet('picturasound-v1', 'curl')
  assert.match(audioCurl, /\/api\/v1\/audio\/generate/)
  assert.match(audioCurl, /"picturasound-v1"/)
  assert.match(audioCurl, /"bpm": 108/)

  const proPy = buildModelSnippet('pi-2.0-pro', 'python')
  assert.match(proPy, /requests\.post/)
  assert.match(proPy, /"pi-2\.0-pro"/)

  const serializedDocs = JSON.stringify(MODEL_DOCS).toLowerCase()
  assert.doesNotMatch(serializedDocs, /alibaba|qwen|dashscope/)
})

test('buildPlaygroundSnippet includes optional style & negative_prompt cleanly and never leaks raw API keys', () => {
  const snippet = buildPlaygroundSnippet({
    apiKey: 'pic_super_secret_key_12345',
    prompt: 'Warm clay vase on oak shelf',
    model: 'pi-1.5-turbo',
    width: 1344,
    height: 768,
    style: 'minimalist',
    negativePrompt: 'watermark, blurry',
    lang: 'curl',
  })

  assert.doesNotMatch(snippet, /pic_super_secret_key_12345/)
  assert.match(snippet, /YOUR_PICTURA_API_KEY/)
  assert.match(snippet, /"width": 1344/)
  assert.match(snippet, /"height": 768/)
  assert.match(snippet, /"style": "minimalist"/)
  assert.match(snippet, /"negative_prompt": "watermark, blurry"/)

  const cleanNoOptionals = buildPlaygroundSnippet({
    prompt: 'Simple landscape',
    model: 'pi-1.0',
    width: 1024,
    height: 1024,
    style: 'none',
    negativePrompt: '   ',
    lang: 'typescript',
  })
  assert.doesNotMatch(cleanNoOptionals, /negative_prompt/)
  assert.doesNotMatch(cleanNoOptionals, /"style"/)
})

test('buildEndpointSnippet builds valid snippets for GET and POST endpoints', () => {
  const modelsEndpoint = API_ENDPOINTS.find((e) => e.path === '/api/v1/models')
  assert.ok(modelsEndpoint)
  const modelsCurl = buildEndpointSnippet(modelsEndpoint, 'curl')
  assert.equal(modelsCurl, 'curl "https://picturaai.sbs/api/v1/models"')

  const batchStatus = API_ENDPOINTS.find((e) => e.path === '/api/v1/batch/{id}')
  assert.ok(batchStatus)
  const batchTs = buildEndpointSnippet(batchStatus, 'typescript')
  assert.match(batchTs, /\/api\/v1\/batch\/412/)
  assert.match(batchTs, /Authorization/)

  assert.ok(API_ERROR_CODES.length >= 6)
  assert.ok(STYLE_PRESET_DOCS.length >= 8)
})
