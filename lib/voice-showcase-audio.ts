/**
 * Pure helpers behind the voice showcase player: waveform peaks from decoded audio,
 * transcript pacing and clock labels. Kept framework-free so they are unit tested.
 */

/** Reduce decoded PCM samples to `bars` normalised peak heights in [0, 1]. */
export function computePeaks(samples: ArrayLike<number>, bars: number): number[] {
  const count = Math.max(1, Math.floor(bars))
  if (!samples || samples.length === 0) return Array.from({ length: count }, () => 0)

  const bucket = samples.length / count
  const raw: number[] = []
  for (let i = 0; i < count; i++) {
    const start = Math.floor(i * bucket)
    const end = Math.max(start + 1, Math.floor((i + 1) * bucket))
    let sumSquares = 0
    let n = 0
    for (let j = start; j < end && j < samples.length; j++) {
      const v = samples[j]
      sumSquares += v * v
      n++
    }
    raw.push(n ? Math.sqrt(sumSquares / n) : 0)
  }

  const max = Math.max(...raw)
  if (max <= 0) return raw.map(() => 0)
  return raw.map((v) => Number((v / max).toFixed(3)))
}

export interface TranscriptWord {
  text: string
  /** Share of the clip (0-1) at which this word starts. */
  start: number
  /** Share of the clip (0-1) at which this word ends. */
  end: number
}

/**
 * Split a script into words with an estimated position in the clip. Weights follow
 * character count plus a pause after punctuation. It is an estimate from the text,
 * not provider word timestamps.
 */
export function buildTranscriptTiming(script: string): TranscriptWord[] {
  const words = script.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []

  const weights = words.map((word) => {
    const letters = word.replace(/[^\p{L}\p{N}]/gu, '').length || 1
    const pause = /[.!?]$/.test(word) ? 4 : /[,;:]$/.test(word) ? 2 : 0
    return letters + 1.5 + pause
  })
  const total = weights.reduce((a, b) => a + b, 0)

  let cursor = 0
  return words.map((text, i) => {
    const start = cursor / total
    cursor += weights[i]
    return { text, start, end: cursor / total }
  })
}

/** Index of the word being spoken at `progress` (0-1); -1 before playback starts. */
export function getActiveWordIndex(words: TranscriptWord[], progress: number): number {
  if (words.length === 0 || !(progress > 0)) return -1
  if (progress >= 1) return words.length - 1
  for (let i = 0; i < words.length; i++) {
    if (progress < words[i].end) return i
  }
  return words.length - 1
}

/** 0:07, 1:05. Unknown or invalid durations render as --:-- */
export function formatClock(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return '--:--'
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** Clamp a seek target in seconds to the clip. */
export function clampSeek(target: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0
  return Math.min(duration, Math.max(0, target))
}

/** How long each voice stays featured before the section moves to the next one. */
export const FEATURE_CYCLE_MS = 7000

/** Next featured index, wrapping around. */
export function nextFeaturedIndex(current: number, total: number): number {
  if (total <= 0) return 0
  return (((current + 1) % total) + total) % total
}

/**
 * A calm, deterministic waveform outline shown before a sample is decoded, seeded by the
 * voice ID so each card keeps its own silhouette between renders (and on the server).
 */
export function placeholderPeaks(seed: string, bars: number): number[] {
  const count = Math.max(1, Math.floor(bars))
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const rand = () => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return ((h >>> 0) % 1000) / 1000
  }
  return Array.from({ length: count }, (_, i) => {
    const envelope = Math.sin(((i + 0.5) / count) * Math.PI)
    const value = 0.22 + envelope * 0.5 + rand() * 0.28
    return Number(Math.min(1, value).toFixed(3))
  })
}

/**
 * Height (0-1) of one waveform bar while audio plays: the bar's recorded peak, lifted by
 * the live analyser level for its frequency band. Never collapses to nothing.
 */
export function liveBarHeight(peak: number, level: number): number {
  const p = Math.min(1, Math.max(0, peak || 0))
  const l = Math.min(1, Math.max(0, level || 0))
  return Number(Math.min(1, 0.14 + 0.86 * (0.5 * p + 0.5 * l)).toFixed(3))
}

/** Static bar height (0-1) for a recorded or placeholder peak. */
export function restBarHeight(peak: number): number {
  const p = Math.min(1, Math.max(0, peak || 0))
  return Number((0.14 + 0.86 * p).toFixed(3))
}
