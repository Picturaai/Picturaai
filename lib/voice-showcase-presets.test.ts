import test from 'node:test'
import assert from 'node:assert/strict'
import {
  VOICE_SHOWCASE_PRESETS,
  getVoiceShowcasePreset,
  computeDotWaveMetrics,
} from './voice-showcase-presets'

test('provides 4 distinct voice archetype presets with backdrops, traits, and scripts', () => {
  assert.equal(VOICE_SHOWCASE_PRESETS.length, 4)
  const ids = new Set(VOICE_SHOWCASE_PRESETS.map((p) => p.id))
  assert.equal(ids.size, 4)
  assert.equal(new Set(VOICE_SHOWCASE_PRESETS.map((p) => p.referenceId)).size, 4)

  for (const preset of VOICE_SHOWCASE_PRESETS) {
    assert.ok(preset.title.length > 0)
    assert.match(preset.referenceId, /^[a-f0-9]{32}$/)
    assert.ok(preset.voiceName.length > 0)
    assert.equal(preset.traits.length, 3)
    assert.ok(preset.script.length >= 40)
    assert.ok(preset.backdropImage.startsWith('/images/voice/voice_card_'))
    assert.ok(preset.fallbackGradient.includes('linear-gradient'))
  }
})

test('getVoiceShowcasePreset enforces strict allowlist lookup', () => {
  assert.equal(getVoiceShowcasePreset('customer-support')?.title, 'Customer support')
  assert.equal(getVoiceShowcasePreset('narrator')?.title, 'Narrator')
  assert.equal(getVoiceShowcasePreset('unknown-id'), null)
  assert.equal(getVoiceShowcasePreset(''), null)
  assert.equal(getVoiceShowcasePreset(null), null)
})

test('computeDotWaveMetrics returns calm baseline when idle and bounded ripple when active', () => {
  const idle = computeDotWaveMetrics(9, 18, false, 0)
  assert.equal(idle.offsetY, 0)
  assert.equal(idle.scale, 1)
  assert.ok(idle.opacity > 0.25 && idle.opacity <= 0.6)

  const active = computeDotWaveMetrics(9, 18, true, 1.2)
  assert.ok(Math.abs(active.offsetY) <= 7)
  assert.ok(active.scale >= 1 && active.scale <= 1.5)
  assert.ok(active.opacity >= 0.45 && active.opacity <= 1)
})
