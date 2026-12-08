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
  /** Accent / language chip: the pinned references are Nigerian voices reading English scripts. */
  accent: string
  referenceId: string
  script: string
  backdropImage: string
  fallbackGradient: string
}

// Showcase names are editorial aliases, not the identities of the public voice uploaders.
// Keep these Nigerian references independent of the studio-wide curated personas.
export const VOICE_SHOWCASE_PRESETS: VoiceShowcasePreset[] = [
  {
    id: 'customer-support',
    title: 'Customer support',
    traits: ['Patient', 'Reassuring', 'Knowledgeable'],
    voiceName: 'Amara',
    accent: 'Nigerian English',
    referenceId: 'bd08f3f4161b43258d7e02fcc0234382',
    script:
      "I can see your order is already in transit, and I've upgraded it to priority delivery at no extra cost. You'll receive a live update the moment it reaches your street.",
    backdropImage: '/images/voice/voice_card_support_nigerian.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #F5E6DC 0%, #E7C6B3 48%, #EFE2D6 100%)',
  },
  {
    id: 'narrator',
    title: 'Narrator',
    traits: ['Warm', 'Cinematic', 'Storyteller'],
    voiceName: 'Tunde',
    accent: 'Nigerian English',
    referenceId: '502e143036d64df082b70b626058d9ed',
    script:
      'The harmattan breeze drifted across the courtyard as the city lamps flickered awake, carrying the quiet rhythm of an evening about to change everything.',
    backdropImage: '/images/voice/voice_card_narrator_nigerian.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #F4ECE4 0%, #DECBC0 52%, #EDE4DC 100%)',
  },
  {
    id: 'podcast-host',
    title: 'Podcast host',
    traits: ['Conversational', 'Natural', 'Engaging'],
    voiceName: 'Chidi',
    accent: 'Nigerian English',
    referenceId: '4287969fde684ef68a6a72a314d773cf',
    script:
      "Welcome back to Creative Currents. Today we're talking about how independent studios across Lagos and London are scoring entire episodes in minutes.",
    backdropImage: '/images/voice/voice_card_podcast_nigerian.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #F6EBDC 0%, #E5C79C 50%, #F2E2CE 100%)',
  },
  {
    id: 'voice-agent',
    title: 'Voice agent',
    traits: ['Clear', 'Responsive', 'Human-like'],
    voiceName: 'Zainab',
    accent: 'Nigerian English',
    referenceId: 'f248b08382a244a087ab5ee5fda8f6c2',
    script:
      "Hi there! I've checked tomorrow's calendar and reserved the 2:30 PM studio session for your team. Would you like me to send the confirmation now?",
    backdropImage: '/images/voice/voice_card_agent_nigerian.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #F2EDE6 0%, #D8C9BC 50%, #E7D5C7 100%)',
  },
]

export function getVoiceShowcasePreset(id: string | null | undefined): VoiceShowcasePreset | null {
  if (!id) return null
  return VOICE_SHOWCASE_PRESETS.find((preset) => preset.id === id) || null
}
