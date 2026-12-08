import { describe, expect, it } from 'vitest'
import {
  buildTranscriptTiming,
  clampSeek,
  computePeaks,
  formatClock,
  getActiveWordIndex,
} from '@/lib/voice-showcase-audio'
import { VOICE_SHOWCASE_PRESETS } from '@/lib/voice-showcase-presets'

describe('voice showcase audio helpers', () => {
  it('reduces decoded samples to normalised peaks that follow loudness', () => {
    const quiet = Array.from({ length: 100 }, () => 0.1)
    const loud = Array.from({ length: 100 }, (_, i) => (i % 2 ? 0.8 : -0.8))
    const peaks = computePeaks(new Float32Array([...quiet, ...loud]), 4)
    expect(peaks).toHaveLength(4)
    expect(Math.max(...peaks)).toBe(1)
    expect(peaks[0]).toBeCloseTo(0.125, 2)
    expect(peaks[3]).toBe(1)
  })

  it('returns flat peaks for silence or no data instead of inventing a shape', () => {
    expect(computePeaks(new Float32Array(50), 8)).toEqual(Array(8).fill(0))
    expect(computePeaks([], 5)).toEqual(Array(5).fill(0))
  })

  it('spreads every script word across the clip in order', () => {
    for (const preset of VOICE_SHOWCASE_PRESETS) {
      const words = buildTranscriptTiming(preset.script)
      expect(words.map((w) => w.text).join(' ')).toBe(preset.script)
      expect(words[0].start).toBe(0)
      expect(words.at(-1)!.end).toBeCloseTo(1, 10)
      for (let i = 1; i < words.length; i++) expect(words[i].start).toBeCloseTo(words[i - 1].end, 10)
    }
  })

  it('highlights nothing before playback, then advances monotonically to the last word', () => {
    const words = buildTranscriptTiming('One two, three. Four five')
    expect(getActiveWordIndex(words, 0)).toBe(-1)
    expect(getActiveWordIndex(words, 0.01)).toBe(0)
    let last = -1
    for (let p = 0.01; p <= 1; p += 0.01) {
      const idx = getActiveWordIndex(words, p)
      expect(idx).toBeGreaterThanOrEqual(last)
      last = idx
    }
    expect(getActiveWordIndex(words, 1)).toBe(words.length - 1)
  })

  it('formats clocks and clamps seeks', () => {
    expect(formatClock(7.9)).toBe('0:07')
    expect(formatClock(65)).toBe('1:05')
    expect(formatClock(NaN)).toBe('--:--')
    expect(formatClock(null)).toBe('--:--')
    expect(clampSeek(-3, 10)).toBe(0)
    expect(clampSeek(14, 10)).toBe(10)
    expect(clampSeek(4, 0)).toBe(0)
  })
})
