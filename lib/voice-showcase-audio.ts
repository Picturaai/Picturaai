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
