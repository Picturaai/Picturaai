export const FISH_AUDIO_BASE_URL = 'https://api.fish.audio'

export function getVoiceApiKey(): string {
  return (
    process.env.FISH_AUDIO_API_KEY?.trim() ||
    process.env.FISH_API_KEY?.trim() ||
    process.env.AUDIO_FISH_API_KEY?.trim() ||
    process.env.FISHAUDIO_API_KEY?.trim() ||
    process.env.FISH_AUDIO_KEY?.trim() ||
    process.env.AUDIOFISH_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_FISH_AUDIO_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_FISH_API_KEY?.trim() ||
    ''
  )
}

export type FishTtsModel =
  | 's3-pro'
  | 's3-pro-free'
  | 's2.1-pro'
  | 's2.1-pro-free'
  | 's2-pro'
  | 's1'
export type FishAsrModel = 'transcribe-2-pro' | 'transcribe-1-pro'
export type FishAudioFormat = 'mp3' | 'wav' | 'opus'

export const ALLOWED_TTS_MODELS: readonly FishTtsModel[] = [
  's3-pro',
  's3-pro-free',
  's2.1-pro',
  's2.1-pro-free',
  's2-pro',
  's1',
] as const

export function getModelFallbackChain(requested: FishTtsModel): FishTtsModel[] {
  const ordered: FishTtsModel[] = [
    requested,
    's3-pro-free',
    's2.1-pro-free',
    's2-pro',
    's2.1-pro',
    's1',
  ]
  return Array.from(new Set(ordered))
}
export const ALLOWED_AUDIO_FORMATS: readonly FishAudioFormat[] = ['mp3', 'wav', 'opus'] as const
export const MAX_TTS_TEXT_LENGTH = 4000
export const MAX_AUDIO_UPLOAD_BYTES = 15 * 1024 * 1024 // 15 MB

export const ALLOWED_AUDIO_MIME_TYPES = new Set<string>([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/flac',
  'audio/aac',
])

export interface VoicePersona {
  id: string
  referenceId?: string
  name: string
  role: string
  traits: string[]
  language: string
  accent: string
  avatar: string
  sampleScript: string
  sampleAudioUrl?: string
  pitch: number
  rate: number
  source: 'curated' | 'fish-audio' | 'cloned'
}

export interface EmotionTag {
  id: string
  label: string
  token: string
  category: 'delivery' | 'emotion' | 'cue'
}

export interface VoiceLanguageOption {
  code: string
  label: string
  nativeName: string
  sampleText: string
}

export const VOICE_LANGUAGES: VoiceLanguageOption[] = [
  {
    code: 'en',
    label: 'English',
    nativeName: 'English',
    sampleText:
      "Hey, I heard you're building with Pictura Voice. (excited) Every subtle pause, inflection, and breath comes through naturally — (whisper) even when you lower your voice for a secret.",
  },
  {
    code: 'es',
    label: 'Spanish',
    nativeName: 'Español',
    sampleText:
      'Hola, bienvenido a Pictura Voice. (happy) Ahora puedes crear narraciones naturales con matices reales en segundos.',
  },
  {
    code: 'fr',
    label: 'French',
    nativeName: 'Français',
    sampleText:
      'Bonjour et bienvenue sur Pictura Voice. (calm) Chaque phrase garde une intonation fluide, chaleureuse et humaine.',
  },
  {
    code: 'de',
    label: 'German',
    nativeName: 'Deutsch',
    sampleText:
      'Willkommen bei Pictura Voice. (calm) Natürliche Sprachsynthese mit präzisem Rhythmus und klarer Betonung.',
  },
  {
    code: 'zh',
    label: 'Chinese',
    nativeName: '中文',
    sampleText:
      '欢迎使用 Pictura Voice。(happy) 无论是播客旁白还是实时对话，每一句话都自然生动。',
  },
  {
    code: 'ja',
    label: 'Japanese',
    nativeName: '日本語',
    sampleText:
      'Pictura Voiceへようこそ。(calm) 自然な間と感情表現で、リアルな音声体験を届けます。',
  },
  {
    code: 'ko',
    label: 'Korean',
    nativeName: '한국어',
    sampleText:
      'Pictura Voice에 오신 것을 환영합니다. (happy) 섬세한 감정과 자연스러운 억양을 그대로 담아냅니다.',
  },
  {
    code: 'ar',
    label: 'Arabic',
    nativeName: 'العربية',
    sampleText:
      'مرحباً بك في بيكتورا فويس. (calm) أصوات طبيعية واضحة تنقل المعنى والإحساس بدقة عالية.',
  },
  {
    code: 'pt',
    label: 'Portuguese',
    nativeName: 'Português',
    sampleText:
      'Olá! Bem-vindo ao Pictura Voice. (happy) Vozes expressivas e realistas prontas para histórias e produtos.',
  },
  {
    code: 'hi',
    label: 'Hindi',
    nativeName: 'हिन्दी',
    sampleText:
      'Pictura Voice में आपका स्वागत है। (calm) हर शब्द में स्पष्ट उच्चारण और स्वाभाविक भाव।',
  },
  {
    code: 'yo',
    label: 'Yoruba',
    nativeName: 'Yorùbá',
    sampleText:
      'Ẹ káàbọ̀ sí Pictura Voice. (happy) Ohùn tó dán mọ́rán tí ó ń sọ ìtàn rẹ pẹ̀lú ìmọ̀lára gidi.',
  },
]

export const EMOTION_TAGS: EmotionTag[] = [
  { id: 'happy', label: 'Happy', token: '(happy)', category: 'emotion' },
  { id: 'calm', label: 'Calm', token: '(calm)', category: 'emotion' },
  { id: 'excited', label: 'Excited', token: '(excited)', category: 'emotion' },
  { id: 'empathetic', label: 'Empathetic', token: '(empathetic)', category: 'emotion' },
  { id: 'whisper', label: 'Whisper', token: '(whisper)', category: 'delivery' },
  { id: 'dramatic', label: 'Dramatic', token: '(dramatic)', category: 'delivery' },
  { id: 'sigh', label: 'Sigh', token: '(sigh)', category: 'cue' },
  { id: 'laughing', label: 'Laughing', token: '(laughing)', category: 'cue' },
]

export const CURATED_VOICE_PERSONAS: VoicePersona[] = [
  {
    id: 'kofi-mensah',
    referenceId: 'bf322df2096a46f18c579d0baa36f41d',
    name: 'Kofi Mensah',
    role: 'Documentary & Storyteller',
    traits: ['Warm', 'Resonant', 'Expressive'],
    language: 'en',
    accent: 'Warm Baritone · Studio Narrative',
    avatar: '/images/voice/voice_portrait_black_man_1796638252438.jpg',
    sampleScript:
      'Five seconds is easy. Five minutes is the real test. (calm) When a story stretches across chapters, cadence and quiet pauses matter more than volume.',
    pitch: 0.92,
    rate: 0.96,
    source: 'curated',
  },
  {
    id: 'min-ji-park',
    referenceId: '933563129e564b19a115bedd57b7406a',
    name: 'Min-ji Park',
    role: 'Customer Support',
    traits: ['Patient', 'Reassuring', 'Clear'],
    language: 'en',
    accent: 'Neutral · Studio Clear',
    avatar: '/images/voice/voice_portrait_east_asian_woman_1796638253064.jpg',
    sampleScript:
      "I completely understand why that delay was frustrating. (empathetic) I've already checked your order, prioritized the replacement, and sent confirmation to your inbox.",
    pitch: 1.08,
    rate: 1.0,
    source: 'curated',
  },
  {
    id: 'aarav-patel',
    referenceId: '536d3a5e000945adb7038665781a4aca',
    name: 'Aarav Patel',
    role: 'Podcast Host',
    traits: ['Conversational', 'Curious', 'Crisp'],
    language: 'en',
    accent: 'Broadcast · Energetic',
    avatar: '/images/voice/voice_portrait_south_asian_man_1796638253888.jpg',
    sampleScript:
      "Welcome back to studio notes! (excited) Today we're breaking down how real-time voice models handle interruption, laughter, and subtle breathing cues.",
    pitch: 0.98,
    rate: 1.04,
    source: 'curated',
  },
  {
    id: 'sofia-herrera',
    referenceId: 'b545c585f631496c914815291da4e893',
    name: 'Sofia Herrera',
    role: 'Multilingual Creator',
    traits: ['Bright', 'Bilingual', 'Dynamic'],
    language: 'es',
    accent: 'English & Spanish · Expressive',
    avatar: '/images/voice/voice_portrait_latina_woman_1796638254739.jpg',
    sampleScript:
      'Switch from English to Spanish mid-sentence without losing your character. (happy) Perfect for creators reaching audiences across continents.',
    pitch: 1.1,
    rate: 1.03,
    source: 'curated',
  },
  {
    id: 'eleanor-vance',
    referenceId: 'c2623f0c075b4492ac367989aee1576f',
    name: 'Eleanor Vance',
    role: 'Audiobook Narrator',
    traits: ['Measured', 'Literary', 'Authoritative'],
    language: 'en',
    accent: 'Editorial · Deep Literary',
    avatar: '/images/voice/voice_portrait_elder_woman_1796638255059.jpg',
    sampleScript:
      'Rain tapped gently against the tall library windows as she opened the leather notebook. (whisper) On the third page, someone had written a single date in ink.',
    pitch: 0.96,
    rate: 0.92,
    source: 'curated',
  },
  {
    id: 'nadia-mansour',
    referenceId: 'bebd3797a58b4b3d9934bf86776b7d2b',
    name: 'Nadia Mansour',
    role: 'Broadcast & Voice Agent',
    traits: ['Poised', 'Articulate', 'Multilingual'],
    language: 'ar',
    accent: 'Global · English, Arabic & French',
    avatar: '/images/voice/voice_portrait_mena_creator_1796638255797.jpg',
    sampleScript:
      'Good evening from the broadcast desk. (calm) With sub-150 millisecond latency, live voice agents respond naturally before the silence ever feels awkward.',
    pitch: 1.04,
    rate: 0.98,
    source: 'curated',
  },
]

export const VOICE_CLONING_SCRIPT =
  'In the warm afternoon light, clear speech carries more than simple words. It holds rhythm, breath, and genuine human intent across every sentence.'

export interface ValidatedTtsInput {
  text: string
  referenceId?: string
  model: FishTtsModel
  format: FishAudioFormat
  speed: number
  volume: number
  latency: 'normal' | 'balanced'
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string }

export function validateTtsPayload(input: unknown): ValidationResult<ValidatedTtsInput> {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' }
  }

  const raw = input as Record<string, unknown>
  const text = typeof raw.text === 'string' ? raw.text.trim() : ''

  if (!text) {
    return { ok: false, error: 'Please enter text to synthesize.' }
  }
  if (text.length > MAX_TTS_TEXT_LENGTH) {
    return {
      ok: false,
      error: `Text exceeds maximum length of ${MAX_TTS_TEXT_LENGTH} characters.`,
    }
  }

  const rawModel = typeof raw.model === 'string' ? raw.model : 's3-pro'
  const model: FishTtsModel = ALLOWED_TTS_MODELS.includes(rawModel as FishTtsModel)
    ? (rawModel as FishTtsModel)
    : 's3-pro'

  const rawFormat = typeof raw.format === 'string' ? raw.format : 'mp3'
  const format: FishAudioFormat = ALLOWED_AUDIO_FORMATS.includes(rawFormat as FishAudioFormat)
    ? (rawFormat as FishAudioFormat)
    : 'mp3'

  const rawSpeed = typeof raw.speed === 'number' && Number.isFinite(raw.speed) ? raw.speed : 1.0
  const speed = Math.min(2.0, Math.max(0.5, Number(rawSpeed.toFixed(2))))

  const rawVolume = typeof raw.volume === 'number' && Number.isFinite(raw.volume) ? raw.volume : 0
  const volume = Math.min(20, Math.max(-20, Math.round(rawVolume)))

  const latency = raw.latency === 'balanced' ? 'balanced' : 'normal'

  const referenceId =
    typeof raw.referenceId === 'string' && /^[a-zA-Z0-9_-]{4,128}$/.test(raw.referenceId.trim())
      ? raw.referenceId.trim()
      : undefined

  return {
    ok: true,
    data: {
      text,
      referenceId,
      model,
      format,
      speed,
      volume,
      latency,
    },
  }
}

export function buildFishTtsRequest(input: ValidatedTtsInput, apiKey: string) {
  const body: Record<string, unknown> = {
    text: input.text,
    format: input.format,
    latency: input.latency,
    normalize: true,
    temperature: 0.7,
    top_p: 0.7,
    prosody: {
      speed: input.speed,
      volume: input.volume,
    },
  }

  if (input.referenceId) {
    body.reference_id = input.referenceId
  }

  return {
    url: `${FISH_AUDIO_BASE_URL}/v1/tts`,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      model: input.model,
    },
    body,
  }
}

export function getAudioContentType(format: FishAudioFormat): string {
  switch (format) {
    case 'wav':
      return 'audio/wav'
    case 'opus':
      return 'audio/ogg'
    case 'mp3':
    default:
      return 'audio/mpeg'
  }
}

export function insertEmotionTag(script: string, token: string, cursorPos?: number): string {
  const cleanToken = token.trim()
  if (!cleanToken) return script

  if (typeof cursorPos === 'number' && cursorPos >= 0 && cursorPos <= script.length) {
    const before = script.slice(0, cursorPos)
    const after = script.slice(cursorPos)
    const prefixSpace = before.length > 0 && !before.endsWith(' ') ? ' ' : ''
    const suffixSpace = after.length > 0 && !after.startsWith(' ') ? ' ' : ' '
    return `${before}${prefixSpace}${cleanToken}${suffixSpace}${after}`.replace(/\s{2,}/g, ' ')
  }

  const trimmed = script.trim()
  return trimmed ? `${trimmed} ${cleanToken} ` : `${cleanToken} `
}

export function validateAudioUpload(file: {
  size: number
  type: string
  name: string
}): ValidationResult<{ safeName: string; mimeType: string }> {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    return { ok: false, error: 'Uploaded audio file is empty.' }
  }

  if (file.size > MAX_AUDIO_UPLOAD_BYTES) {
    return { ok: false, error: 'Audio file must be 15 MB or smaller.' }
  }

  const normalizedType = (file.type || '').toLowerCase().split(';')[0].trim()
  const ext = (file.name || '').toLowerCase().split('.').pop() || ''
  const allowedExts = new Set(['mp3', 'wav', 'webm', 'ogg', 'm4a', 'mp4', 'flac', 'aac'])

  if (normalizedType && !ALLOWED_AUDIO_MIME_TYPES.has(normalizedType) && !allowedExts.has(ext)) {
    return {
      ok: false,
      error: 'Unsupported audio format. Please upload MP3, WAV, WebM, OGG, M4A, or FLAC.',
    }
  }

  const safeName = (file.name || 'sample.wav')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80)

  return {
    ok: true,
    data: {
      safeName: safeName || 'sample.wav',
      mimeType: normalizedType || 'audio/wav',
    },
  }
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function normalizeFishModelsResponse(payload: unknown): VoicePersona[] {
  if (!payload || typeof payload !== 'object') return []
  const items = (payload as { items?: unknown[] }).items
  if (!Array.isArray(items)) return []

  const fallbackAvatars = CURATED_VOICE_PERSONAS.map((p) => p.avatar)

  return items
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 24)
    .map((item, idx) => {
      const id = String(item._id || item.id || `fish-voice-${idx}`)
      const title = String(item.title || 'Studio Voice').trim().slice(0, 60)
      const description = String(item.description || '').trim()
      const tags = Array.isArray(item.tags)
        ? item.tags.map((t) => String(t)).filter(Boolean).slice(0, 3)
        : []
      const languages = Array.isArray(item.languages)
        ? item.languages.map((l) => String(l)).filter(Boolean)
        : ['en']

      const rawSamples = Array.isArray(item.samples) ? item.samples : []
      const firstSample = rawSamples[0] as Record<string, unknown> | undefined
      const sampleAudioUrl =
        firstSample && typeof firstSample.audio === 'string' && firstSample.audio.startsWith('http')
          ? firstSample.audio
          : undefined
      const sampleText =
        firstSample && typeof firstSample.text === 'string' && firstSample.text.trim().length > 8
          ? firstSample.text.trim().slice(0, 280)
          : VOICE_LANGUAGES.find((l) => l.code === languages[0])?.sampleText ||
            VOICE_LANGUAGES[0].sampleText

      return {
        id: `fish-${id}`,
        referenceId: id,
        name: title,
        role: description ? description.slice(0, 48) : 'Studio Community Voice',
        traits: tags.length > 0 ? tags : ['Natural', 'Expressive'],
        language: languages[0] || 'en',
        accent: languages.slice(0, 2).join(' · ').toUpperCase(),
        avatar: fallbackAvatars[idx % fallbackAvatars.length],
        sampleScript: sampleText,
        sampleAudioUrl,
        pitch: 1.0,
        rate: 1.0,
        source: 'fish-audio' as const,
      }
    })
}

export function stripEmotionTagsForBrowserSpeech(text: string): string {
  return text.replace(/\([a-zA-Z\s-]{2,24}\)/g, '').replace(/\s{2,}/g, ' ').trim()
}
