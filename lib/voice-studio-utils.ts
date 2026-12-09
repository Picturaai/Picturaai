import type { FishAudioFormat } from './fish-audio'

export type StudioGenerationType = 'tts' | 'clone' | 'sfx' | 'stem' | 'audiobook' | 'stt'

export interface StudioGenerationItem {
  id: string
  type: StudioGenerationType
  source: 'studio' | 'saved'
  text: string
  voiceId?: string
  voiceName: string
  voiceAvatar: string
  model: string
  format: FishAudioFormat | 'wav'
  audioUrl?: string
  durationSec?: number
  provider: 'pictura-voice' | 'studio-dsp'
  createdAt: string
  timestamp: number
  savedToAssets?: boolean
}

export interface AudiobookBlock {
  id: string
  speakerName: string
  voiceId: string
  voiceAvatar: string
  emotion: string
  text: string
  audioUrl?: string
}

export interface AudiobookProject {
  id: string
  title: string
  updatedAt: string
  blocks: AudiobookBlock[]
}

export interface TextTokenSegment {
  kind: 'tag' | 'text'
  value: string
}

export const EXPRESSIVE_TAG_PRESETS = [
  { label: 'soft', token: '[soft]' },
  { label: 'breathy', token: '[breathy]' },
  { label: 'pause', token: '[pause]' },
  { label: 'long pause', token: '[long pause]' },
  { label: 'whisper', token: '[whisper]' },
  { label: 'sad', token: '[sad]' },
  { label: 'emphasis', token: '[emphasis]' },
  { label: 'indifferent', token: '[indifferent]' },
  { label: 'mysterious', token: '[mysterious]' },
  { label: 'sigh', token: '[sigh]' },
  { label: 'laughing', token: '[laughing]' },
] as const

export function parseExpressiveTokens(input: string): TextTokenSegment[] {
  if (!input) return []
  const regex = /(\[[^\]]{1,48}\]|<\/?[a-zA-Z\s-]{2,24}>|\([a-zA-Z\s-]{2,24}\))/g
  const segments: TextTokenSegment[] = []
  let lastIndex = 0

  let match: RegExpExecArray | null
  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', value: input.slice(lastIndex, match.index) })
    }
    segments.push({ kind: 'tag', value: match[0] })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < input.length) {
    segments.push({ kind: 'text', value: input.slice(lastIndex) })
  }

  return segments
}

export function autoEnhanceScript(script: string): string {
  const trimmed = script.trim()
  if (!trimmed) return ''
  // Avoid duplicating tags if user already inserted bracket or paren tags
  if (/\[[^\]]+\]|<[a-zA-Z]+>/.test(trimmed)) {
    return trimmed
  }

  const sentences = trimmed
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)

  if (sentences.length === 0) return trimmed

  return sentences
    .map((sentence, idx) => {
      if (idx === 0) return `[soft] ${sentence}`
      if (idx === sentences.length - 1 && sentences.length > 1) return `[emphasis] ${sentence}`
      return `[pause] ${sentence}`
    })
    .join(' ')
}

export function formatShortTimestamp(timestamp: number): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return 'Just now'
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  return `${mm}-${dd} ${hh}:${min}`
}

export function getDateGroupLabel(timestamp: number, now = Date.now()): string {
  const date = new Date(timestamp)
  const current = new Date(now)
  if (
    date.getFullYear() === current.getFullYear() &&
    date.getMonth() === current.getMonth() &&
    date.getDate() === current.getDate()
  ) {
    return 'Today'
  }
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[date.getMonth()]} ${date.getDate()}`
}

export interface GroupedGenerationBatch {
  label: string
  items: StudioGenerationItem[]
}

export function filterAndGroupGenerations(
  items: StudioGenerationItem[],
  query: string,
  typeFilter: 'all' | StudioGenerationType,
  sourceFilter: 'all' | 'studio' | 'saved',
  now = Date.now()
): GroupedGenerationBatch[] {
  const q = query.trim().toLowerCase()
  const filtered = items.filter((item) => {
    const matchesQuery =
      !q ||
      item.text.toLowerCase().includes(q) ||
      item.voiceName.toLowerCase().includes(q) ||
      item.model.toLowerCase().includes(q)
    const matchesType = typeFilter === 'all' || item.type === typeFilter
    const matchesSource =
      sourceFilter === 'all' ||
      (sourceFilter === 'saved' ? Boolean(item.savedToAssets) : item.source === 'studio')
    return matchesQuery && matchesType && matchesSource
  })

  const groups = new Map<string, StudioGenerationItem[]>()
  for (const item of filtered) {
    const label = getDateGroupLabel(item.timestamp, now)
    const existing = groups.get(label) || []
    existing.push(item)
    groups.set(label, existing)
  }

  return Array.from(groups.entries()).map(([label, batch]) => ({
    label,
    items: batch,
  }))
}

export function getGenerationTypeLabel(type: StudioGenerationType): string {
  switch (type) {
    case 'tts':
      return 'Text to Speech'
    case 'clone':
      return 'Voice Cloning'
    case 'sfx':
      return 'Sound Effects'
    case 'stem':
      return 'Stem Splitter'
    case 'audiobook':
      return 'Audiobooks'
    case 'stt':
      return 'Speech to Text'
  }
}

/**
 * Encodes normalized [-1, 1] mono Float32Array PCM samples into a valid 16-bit PCM RIFF/WAVE Uint8Array.
 */
export function encodeWavFromMonoSamples(samples: Float32Array, sampleRate = 22050): Uint8Array {
  const numSamples = samples.length
  const bytesPerSample = 2
  const dataSize = numSamples * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true) // PCM header length
  view.setUint16(20, 1, true) // Linear PCM
  view.setUint16(22, 1, true) // Mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * bytesPerSample, true)
  view.setUint16(32, bytesPerSample, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, dataSize, true)

  let offset = 44
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true)
    offset += 2
  }

  return new Uint8Array(buffer)
}

/**
 * Synthesizes deterministic procedural studio sound effects (rain, pad, chime, surf, footsteps, whoosh)
 */
export function renderProceduralSoundEffect(
  prompt: string,
  durationSec = 4,
  sampleRate = 22050
): Float32Array {
  const safeDuration = Math.min(12, Math.max(2, durationSec))
  const length = Math.floor(safeDuration * sampleRate)
  const out = new Float32Array(length)
  const lower = prompt.toLowerCase()

  // Seed deterministic noise generator from prompt text
  let seed = 2166136261
  for (let i = 0; i < lower.length; i++) {
    seed ^= lower.charCodeAt(i)
    seed = Math.imul(seed, 16777619)
  }
  const nextRand = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return ((seed >>> 0) / 4294967295) * 2 - 1
  }

  const isRainOrOcean = /rain|thunder|ocean|wave|wind|water|storm/.test(lower)
  const isFootsteps = /footstep|step|knock|tap|wood|type/.test(lower)
  const isChime = /bell|chime|piano|ring|spark|notification/.test(lower)
  const isWhoosh = /whoosh|swoosh|cinematic|riser|transition|sweep/.test(lower)

  let lpState = 0
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate
    const progress = i / length
    const fadeEnv =
      Math.min(1, t / 0.12) * Math.min(1, (safeDuration - t) / 0.25)

    let sample = 0
    if (isRainOrOcean) {
      const white = nextRand()
      lpState = lpState * 0.88 + white * 0.12
      const swell = 0.55 + 0.45 * Math.sin(t * 1.1)
      const rumble = Math.sin(2 * Math.PI * 58 * t) * (lower.includes('thunder') ? 0.18 : 0.05)
      sample = (lpState * 1.4 * swell + rumble) * fadeEnv
    } else if (isFootsteps) {
      const beat = t % 0.55
      const hit = beat < 0.09 ? Math.exp(-beat * 36) : 0
      const thud = Math.sin(2 * Math.PI * 115 * beat) * hit * 0.7
      const grit = nextRand() * hit * 0.3
      sample = (thud + grit) * fadeEnv
    } else if (isChime) {
      const strike = (t % 1.4)
      const env = Math.exp(-strike * 3.2)
      const freqs = [523.25, 659.25, 783.99, 1046.5]
      sample =
        freqs.reduce((acc, f, idx) => acc + Math.sin(2 * Math.PI * f * t) / (idx + 1.5), 0) *
        env *
        0.38 *
        fadeEnv
    } else if (isWhoosh) {
      const white = nextRand()
      const cutoff = 0.72 + 0.24 * Math.sin(progress * Math.PI)
      lpState = lpState * cutoff + white * (1 - cutoff)
      const sweepFreq = 90 + progress * 340
      const env = Math.sin(progress * Math.PI)
      sample = (lpState * 1.2 + Math.sin(2 * Math.PI * sweepFreq * t) * 0.28) * env
    } else {
      // Warm analog studio chord pad
      const padFreqs = [130.81, 196.0, 261.63, 329.63]
      const shimmer = 0.8 + 0.2 * Math.sin(2 * Math.PI * 0.4 * t)
      sample =
        padFreqs.reduce((acc, f) => acc + Math.sin(2 * Math.PI * f * t), 0) *
        0.16 *
        shimmer *
        fadeEnv
    }

    out[i] = Math.max(-0.95, Math.min(0.95, sample))
  }

  return out
}

/**
 * Separates a mono buffer into Vocal-band focused and Instrumental/Ambient stems using real DSP filtering.
 */
export function splitAudioBufferIntoStems(
  samples: Float32Array,
  sampleRate = 22050
): { vocals: Float32Array; instrumental: Float32Array } {
  const len = samples.length
  const vocals = new Float32Array(len)
  const instrumental = new Float32Array(len)

  // Simple 1-pole high-pass (~220Hz) + low-pass (~3400Hz) to isolate speech formants cleanly
  const rcHp = 1 / (2 * Math.PI * 240)
  const dt = 1 / sampleRate
  const alphaHp = rcHp / (rcHp + dt)

  const rcLp = 1 / (2 * Math.PI * 3400)
  const alphaLp = dt / (rcLp + dt)

  let prevX = 0
  let hpOut = 0
  let lpOut = 0

  for (let i = 0; i < len; i++) {
    const x = samples[i]
    hpOut = alphaHp * (hpOut + x - prevX)
    prevX = x
    lpOut = lpOut + alphaLp * (hpOut - lpOut)

    const vocalSample = Math.max(-0.95, Math.min(0.95, lpOut * 1.15))
    vocals[i] = vocalSample
    instrumental[i] = Math.max(-0.95, Math.min(0.95, x - vocalSample * 0.72))
  }

  return { vocals, instrumental }
}

/** An instant-clone form the user left before submitting; kept on this device only. */
export interface CloneDraft {
  id: string
  title: string
  description: string
  updatedAt: number
}

export const CLONE_DRAFTS_STORAGE_KEY = 'pictura_voice_clone_drafts'

/** Insert or replace a draft by id, newest first, keeping at most `limit`. */
export function upsertCloneDraft(drafts: CloneDraft[], draft: CloneDraft, limit = 6): CloneDraft[] {
  return [draft, ...drafts.filter((d) => d.id !== draft.id)].slice(0, limit)
}

/** Parse stored drafts defensively: anything malformed is dropped. */
export function parseCloneDrafts(raw: string | null): CloneDraft[] {
  if (!raw) return []
  try {
    const value = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.filter((d): d is CloneDraft =>
      d && typeof d.id === 'string' && typeof d.title === 'string' &&
      typeof d.description === 'string' && typeof d.updatedAt === 'number')
  } catch {
    return []
  }
}
