import { CURATED_VOICE_PERSONAS } from './fish-audio'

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
  referenceId?: string
  script: string
  backdropImage: string
  fallbackGradient: string
  dotCount: number
}

export const VOICE_SHOWCASE_PRESETS: VoiceShowcasePreset[] = [
  {
    id: 'customer-support',
    title: 'Customer support',
    traits: ['Patient', 'Reassuring', 'Knowledgeable'],
    voiceName: CURATED_VOICE_PERSONAS[0]?.name || 'Amara',
    referenceId: CURATED_VOICE_PERSONAS[0]?.referenceId,
    script:
      "I can see your order is already in transit, and I've upgraded it to priority delivery at no extra cost. You'll receive a live update the moment it reaches your street.",
    backdropImage: '/images/voice/voice_card_support_1796748157570.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #F5E6DC 0%, #E7C6B3 48%, #EFE2D6 100%)',
    dotCount: 18,
  },
  {
    id: 'narrator',
    title: 'Narrator',
    traits: ['Warm', 'Cinematic', 'Storyteller'],
    voiceName: CURATED_VOICE_PERSONAS[1]?.name || 'Tunde',
    referenceId: CURATED_VOICE_PERSONAS[1]?.referenceId,
    script:
      'The harmattan breeze drifted across the courtyard as the city lamps flickered awake, carrying the quiet rhythm of an evening about to change everything.',
    backdropImage: '/images/voice/voice_card_narrator_1796748157839.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #F4ECE4 0%, #DECBC0 52%, #EDE4DC 100%)',
    dotCount: 18,
  },
  {
    id: 'podcast-host',
    title: 'Podcast host',
    traits: ['Conversational', 'Natural', 'Engaging'],
    voiceName: CURATED_VOICE_PERSONAS[2]?.name || 'Zainab',
    referenceId: CURATED_VOICE_PERSONAS[2]?.referenceId,
    script:
      "Welcome back to Creative Currents. Today we're talking about how independent studios across Lagos and London are scoring entire episodes in minutes.",
    backdropImage: '/images/voice/voice_card_podcast_1796748157776.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #F6EBDC 0%, #E5C79C 50%, #F2E2CE 100%)',
    dotCount: 18,
  },
  {
    id: 'voice-agent',
    title: 'Voice agent',
    traits: ['Clear', 'Responsive', 'Human-like'],
    voiceName: CURATED_VOICE_PERSONAS[3]?.name || 'Kofi',
    referenceId: CURATED_VOICE_PERSONAS[3]?.referenceId,
    script:
      "Hi there! I've checked tomorrow's calendar and reserved the 2:30 PM studio session for your team. Would you like me to send the confirmation now?",
    backdropImage: '/images/voice/voice_card_agent_1796748161093.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #F2EDE6 0%, #D8C9BC 50%, #E7D5C7 100%)',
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
