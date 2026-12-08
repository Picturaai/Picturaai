export type VoiceShowcasePresetId =
  | 'customer-support'
  | 'narrator'
  | 'podcast-host'
  | 'voice-agent'

export interface VoiceShowcasePreset {
  id: VoiceShowcasePresetId
  title: string
  traits: string[]
  voiceName: string
  referenceId: string
  script: string
  backdropImage: string
  /** Flat paint shown behind the illustration while it loads. */
  fallbackColor: string
  /** Where the face sits in the illustration (object-position, %), so narrow crops keep it. */
  focal: { x: number; y: number }
  dotCount: number
}

// Showcase names are editorial aliases, not the identities of the public voice uploaders.
// Keep these Nigerian references independent of the studio-wide curated personas.
export const VOICE_SHOWCASE_PRESETS: VoiceShowcasePreset[] = [
  {
    id: 'customer-support',
    title: 'Customer support',
    traits: ['Patient', 'Reassuring', 'Knowledgeable'],
    voiceName: 'Amara',
    referenceId: 'bd08f3f4161b43258d7e02fcc0234382',
    script:
      "I can see your order is already in transit, and I've upgraded it to priority delivery at no extra cost. You'll receive a live update the moment it reaches your street.",
    backdropImage: '/images/voice/voice_card_support_nigerian.jpg',
    fallbackColor: '#F9F5EC',
    focal: { x: 67, y: 14 },
    dotCount: 18,
  },
  {
    id: 'narrator',
    title: 'Narrator',
    traits: ['Warm', 'Cinematic', 'Storyteller'],
    voiceName: 'Tunde',
    referenceId: '502e143036d64df082b70b626058d9ed',
    script:
      'The harmattan breeze drifted across the courtyard as the city lamps flickered awake, carrying the quiet rhythm of an evening about to change everything.',
    backdropImage: '/images/voice/voice_card_narrator_nigerian.jpg',
    fallbackColor: '#FBF2E9',
    focal: { x: 64, y: 16 },
    dotCount: 18,
  },
  {
    id: 'podcast-host',
    title: 'Podcast host',
    traits: ['Conversational', 'Natural', 'Engaging'],
    voiceName: 'Chidi',
    referenceId: '4287969fde684ef68a6a72a314d773cf',
    script:
      "Welcome back to Creative Currents. Today we're talking about how independent studios across Lagos and London are scoring entire episodes in minutes.",
    backdropImage: '/images/voice/voice_card_podcast_nigerian.jpg',
    fallbackColor: '#F9F0E6',
    focal: { x: 61, y: 13 },
    dotCount: 18,
  },
  {
    id: 'voice-agent',
    title: 'Voice agent',
    traits: ['Clear', 'Responsive', 'Human-like'],
    voiceName: 'Zainab',
    referenceId: 'f248b08382a244a087ab5ee5fda8f6c2',
    script:
      "Hi there! I've checked tomorrow's calendar and reserved the 2:30 PM studio session for your team. Would you like me to send the confirmation now?",
    backdropImage: '/images/voice/voice_card_agent_nigerian.jpg',
    fallbackColor: '#F9F1E6',
    focal: { x: 63, y: 15 },
    dotCount: 18,
  },
]

export function getVoiceShowcasePreset(id: string | null | undefined): VoiceShowcasePreset | null {
  if (!id) return null
  return VOICE_SHOWCASE_PRESETS.find((preset) => preset.id === id) || null
}

/**
 * Pure deterministic dot-wave offset (in px) and opacity for the horizontal dotted meter.
 */
export function computeDotWaveMetrics(
  index: number,
  total: number,
  active: boolean,
  phase: number
): { offsetY: number; scale: number; opacity: number } {
  const safeTotal = Math.max(1, total)
  const norm = index / Math.max(1, safeTotal - 1)
  const envelope = Math.sin(norm * Math.PI)

  if (!active) {
    return {
      offsetY: 0,
      scale: 1,
      opacity: Number((0.28 + envelope * 0.24).toFixed(3)),
    }
  }

  const wave = Math.sin(phase * 2.4 + index * 0.55) * (0.45 + envelope * 0.55)
  const offsetY = Number((wave * 6.5).toFixed(2))
  const scale = Number((1 + Math.abs(wave) * 0.45).toFixed(3))
  const opacity = Number((0.45 + Math.abs(wave) * 0.5).toFixed(3))

  return { offsetY, scale, opacity }
}
