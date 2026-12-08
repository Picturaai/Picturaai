import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { VOICE_SHOWCASE_PRESETS, computeDotWaveMetrics, getVoiceShowcasePreset } from '@/lib/voice-showcase-presets'
import sitemap from '@/app/sitemap'

describe('Nigerian voice showcase', () => {
  it('pins four independent Nigerian reference voices without borrowing curated positions', () => {
    expect(VOICE_SHOWCASE_PRESETS.map(({ voiceName, referenceId }) => [voiceName, referenceId])).toEqual([
      ['Amara', 'bd08f3f4161b43258d7e02fcc0234382'],
      ['Tunde', '502e143036d64df082b70b626058d9ed'],
      ['Chidi', '4287969fde684ef68a6a72a314d773cf'],
      ['Zainab', 'f248b08382a244a087ab5ee5fda8f6c2'],
    ])
    expect(new Set(VOICE_SHOWCASE_PRESETS.map(p => p.referenceId)).size).toBe(4)
    expect(readFileSync('lib/voice-showcase-presets.ts', 'utf8')).not.toContain('CURATED_VOICE_PERSONAS')
  })

  it('ships a lightweight illustration, traits and professional script for each role', () => {
    for (const preset of VOICE_SHOWCASE_PRESETS) {
      expect(preset.traits).toHaveLength(3)
      expect(preset.script.length).toBeGreaterThan(40)
      expect(preset.backdropImage).toMatch(/^\/images\/voice\/voice_card_\w+_nigerian\.jpg$/)
      const file = `public${preset.backdropImage}`
      expect(existsSync(file)).toBe(true)
      expect(statSync(file).size).toBeLessThan(250_000)
    }
  })

  it('only accepts allowlisted preset IDs', () => {
    for (const preset of VOICE_SHOWCASE_PRESETS) expect(getVoiceShowcasePreset(preset.id)).toBe(preset)
    for (const id of ['unknown', '../narrator', '', null, undefined]) expect(getVoiceShowcasePreset(id)).toBeNull()
  })

  it('keeps idle meters calm and animated meters bounded', () => {
    expect(computeDotWaveMetrics(9, 18, false, 0)).toMatchObject({ offsetY: 0, scale: 1 })
    for (let i = 0; i < 18; i++) {
      const metric = computeDotWaveMetrics(i, 18, true, 1.2)
      expect(Math.abs(metric.offsetY)).toBeLessThanOrEqual(7)
      expect(metric.scale).toBeGreaterThanOrEqual(1)
      expect(metric.scale).toBeLessThanOrEqual(1.5)
    }
  })

  it('fits role titles to their card width without wrapping or truncating either surface', () => {
    const source = readFileSync('components/pictura/picturasound-showcase.tsx', 'utf8')
    expect(source).not.toContain('max-w-[120px]')
    expect(source).not.toContain('max-w-[80px]')
    expect(source).toContain('whitespace-nowrap text-[clamp(0.875rem,8cqi,1.3125rem)]')
    expect(source).toContain('whitespace-nowrap text-[clamp(0.75rem,10cqi,1rem)]')
    expect(source.match(/className=[{"]`?@container/g)).toHaveLength(2)
  })


  it('excludes the recording page from the sitemap and explicitly disables indexing', () => {
    expect(sitemap().some(entry => entry.url.includes('/voice-demo'))).toBe(false)
    const source = readFileSync('app/voice-demo/page.tsx', 'utf8')
    expect(source).toContain('index: false')
    expect(source).toContain('follow: false')
    expect(source).toContain('<PicturaSoundShowcase demo />')
  })
})
