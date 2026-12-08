import { encodeWavFromMonoSamples } from './voice-studio-utils'

export interface StorySpeaker {
  id: string
  name: string
  role: string
  avatar: string
  pitch: number
  rate: number
  accentNote: string
}

export interface StoryBlock {
  id: string
  speakerId: string
  text: string
}

export interface StoryChapter {
  id: string
  title: string
  blocks: StoryBlock[]
}

export interface AfricanStoryTemplate {
  id: string
  title: string
  shortTitle: string
  category: string
  badge: string
  excerpt: string
  soundscape: 'harmattan' | 'sahel' | 'lagos-night' | 'benin-brass'
  durationLabel: string
  speakers: StorySpeaker[]
  chapters: StoryChapter[]
  sampleNarration: string
  isTemplate?: boolean
  updatedAt?: string
}

export interface ConsistentAvatar {
  id: string
  handle: string
  name: string
  style: string
  avatar: string
  description: string
}

export const AFRICAN_STORY_SPEAKERS: Record<string, StorySpeaker> = {
  tunde: {
    id: 'tunde',
    name: 'Tunde Adeyemi',
    role: 'Baritone Narrator',
    avatar: '/images/african/tunde.jpg',
    pitch: 0.9,
    rate: 0.96,
    accentNote: 'Lagos Studio Baritone',
  },
  zainab: {
    id: 'zainab',
    name: 'Zainab Bello',
    role: 'Lead Voice & Investigator',
    avatar: '/images/african/zainab.jpg',
    pitch: 1.06,
    rate: 1.0,
    accentNote: 'Crisp West African Alto',
  },
  amina: {
    id: 'amina',
    name: 'Amina Diallo',
    role: 'Elder Chronicler',
    avatar: '/images/african/amina.jpg',
    pitch: 0.94,
    rate: 0.91,
    accentNote: 'Warm Literary Mezzo',
  },
  kofi: {
    id: 'kofi',
    name: 'Kofi Mensah',
    role: 'Documentary Host',
    avatar: '/images/voice/voice_portrait_black_man_1796638252438.jpg',
    pitch: 0.93,
    rate: 0.98,
    accentNote: 'Accra Warm Tenor',
  },
}

export const CONSISTENT_AFRICAN_AVATARS: ConsistentAvatar[] = [
  {
    id: 'av-zainab',
    handle: '@Zainab',
    name: 'Zainab Bello',
    style: 'Editorial Portrait',
    avatar: '/images/african/zainab.jpg',
    description: 'Poised West African studio presenter in dark espresso knitwear',
  },
  {
    id: 'av-tunde',
    handle: '@Tunde',
    name: 'Tunde Adeyemi',
    style: 'Cinema Host',
    avatar: '/images/african/tunde.jpg',
    description: 'Charismatic Nigerian creator in dark obsidian blazer and terracotta shirt',
  },
  {
    id: 'av-amina',
    handle: '@Amina',
    name: 'Amina Diallo',
    style: 'Heritage Elder',
    avatar: '/images/african/amina.jpg',
    description: 'Dignified African storyteller in indigo and bronze woven headwrap',
  },
  {
    id: 'av-kofi',
    handle: '@Kofi',
    name: 'Kofi Mensah',
    style: 'Documentary',
    avatar: '/images/voice/voice_portrait_black_man_1796638252438.jpg',
    description: 'Warm resonant African filmmaker and podcast narrator',
  },
]

export const AFRICAN_STORY_TEMPLATES: AfricanStoryTemplate[] = [
  {
    id: 'harmattan-vault',
    title: 'The Harmattan Vault',
    shortTitle: 'The Harmattan...',
    category: 'Lagos Audio Drama',
    badge: 'Official Template',
    excerpt:
      'The harmattan dust had not settled over Ikoyi for three days when the brass vault went silent. Somewhere behind its carved mahogany doors...',
    soundscape: 'harmattan',
    durationLabel: '0:42',
    isTemplate: true,
    speakers: [AFRICAN_STORY_SPEAKERS.tunde, AFRICAN_STORY_SPEAKERS.zainab, AFRICAN_STORY_SPEAKERS.amina],
    sampleNarration:
      'The harmattan dust had not settled over Ikoyi for three days when the brass vault went silent. Somewhere behind its carved mahogany doors, the last royal ledger had vanished without a single broken seal.',
    chapters: [
      {
        id: 'hv-ch1',
        title: 'The Sealed Archive',
        blocks: [
          {
            id: 'hv-b1',
            speakerId: 'tunde',
            text: 'The harmattan dust had not settled over Ikoyi for three days when the brass vault went silent. Somewhere behind its carved mahogany doors, the last royal ledger had vanished without a single broken seal.',
          },
          {
            id: 'hv-b2',
            speakerId: 'tunde',
            text: 'The courtyard shutters were bolted from inside. The oil lantern had burned down to warm copper ash. [pause] And of Chief Adewale’s courier, there was no trace at all.',
          },
          {
            id: 'hv-b3',
            speakerId: 'zainab',
            text: 'Tell me everything you heard before dawn. [pause] Leave nothing out, however quiet it seemed.',
          },
          {
            id: 'hv-b4',
            speakerId: 'amina',
            text: '[soft] Just three taps on the bronze lock, like rain hitting dry terracotta—and then the breeze carried the scent of cedarwood toward the lagoon.',
          },
        ],
      },
      {
        id: 'hv-ch2',
        title: 'Footsteps by the Lagoon',
        blocks: [
          {
            id: 'hv-b5',
            speakerId: 'zainab',
            text: '[whisper] Look at the red clay beneath the jetty planks. Whoever crossed at midnight carried a heavy wooden case.',
          },
          {
            id: 'hv-b6',
            speakerId: 'tunde',
            text: 'Across the dark water, a single ferry horn answered in the mist. [pause] The city was waking, and their head start was disappearing fast.',
          },
        ],
      },
    ],
  },
  {
    id: 'crown-of-sahel',
    title: 'Crown of the Sahel',
    shortTitle: 'Crown of the...',
    category: 'Historical Epic',
    badge: 'Official Template',
    excerpt:
      'Before steel roads crossed the savannah, gold caravans moved by starlight from Timbuktu to Kano. Every bell carried the cadence of an empire...',
    soundscape: 'sahel',
    durationLabel: '0:38',
    isTemplate: true,
    speakers: [AFRICAN_STORY_SPEAKERS.amina, AFRICAN_STORY_SPEAKERS.kofi],
    sampleNarration:
      'Before steel roads crossed the savannah, gold caravans moved by starlight from Timbuktu to Kano. Every brass bell on a lead camel carried the rhythm of scholars, astronomers, and master weavers.',
    chapters: [
      {
        id: 'cs-ch1',
        title: 'Starlight Over Timbuktu',
        blocks: [
          {
            id: 'cs-b1',
            speakerId: 'amina',
            text: 'Before steel roads crossed the savannah, gold caravans moved by starlight from Timbuktu to Kano. [pause] Every leather satchel held ink, manuscripts, and maps drawn from memory.',
          },
          {
            id: 'cs-b2',
            speakerId: 'kofi',
            text: '[warm] In the courtyards of Sankore, students read aloud until the desert wind cooled the clay walls. Knowledge was the true crown of the Sahel.',
          },
        ],
      },
    ],
  },
  {
    id: 'third-mainland-midnight',
    title: 'Midnight on Third Mainland',
    shortTitle: 'Midnight on...',
    category: 'Lagos Podcast',
    badge: 'Official Template',
    excerpt:
      'At 1:15 AM the lagoon turns to liquid obsidian, and the bridge lamps stretch like copper thread across Lagos. Tonight we explore African cinema sound...',
    soundscape: 'lagos-night',
    durationLabel: '0:34',
    isTemplate: true,
    speakers: [AFRICAN_STORY_SPEAKERS.tunde, AFRICAN_STORY_SPEAKERS.zainab],
    sampleNarration:
      'At 1:15 AM the lagoon turns to liquid obsidian, and the bridge lights stretch like warm copper thread across Lagos. Welcome back to Night Shift Audio, where we craft soundscapes for African film.',
    chapters: [
      {
        id: 'tm-ch1',
        title: 'Episode 04: Cinema Sound',
        blocks: [
          {
            id: 'tm-b1',
            speakerId: 'tunde',
            text: 'At 1:15 AM the lagoon turns to liquid obsidian, and the bridge lamps stretch like copper thread across Lagos. [pause] Tonight we are unpacking how voice design transforms African cinema.',
          },
          {
            id: 'tm-b2',
            speakerId: 'zainab',
            text: '[soft] When you hear rain on corrugated iron or a distant talking drum, you do not just watch the scene—you feel the city breathing around you.',
          },
        ],
      },
    ],
  },
  {
    id: 'brass-guild-benin',
    title: 'The Brass Guild of Benin',
    shortTitle: 'The Brass Guild...',
    category: 'Cultural Lesson',
    badge: 'Official Template',
    excerpt:
      'Listen closely to the furnace before the bronze is poured. Centuries of lost-wax artistry live in that quiet breath between clay and fire...',
    soundscape: 'benin-brass',
    durationLabel: '0:36',
    isTemplate: true,
    speakers: [AFRICAN_STORY_SPEAKERS.kofi, AFRICAN_STORY_SPEAKERS.amina],
    sampleNarration:
      'Listen closely to the furnace before the bronze is poured on Igun Street. Centuries of Benin lost-wax artistry live in that quiet breath between beeswax, red earth, and glowing fire.',
    chapters: [
      {
        id: 'bg-ch1',
        title: 'Lesson 1: Clay and Fire',
        blocks: [
          {
            id: 'bg-b1',
            speakerId: 'kofi',
            text: 'Listen closely to the bellows along Igun Street before the molten bronze is poured. [pause] Every plaque begins as red earth shaped by patient hands.',
          },
          {
            id: 'bg-b2',
            speakerId: 'amina',
            text: '[dramatic] When the clay mold cools and cracks open, history steps forward in gleaming brass—preserving royal chronicles for generations yet unborn.',
          },
        ],
      },
    ],
  },
]

export function searchStoryProjectsAndTemplates(
  userProjects: AfricanStoryTemplate[],
  templates: AfricanStoryTemplate[],
  query: string
): { projects: AfricanStoryTemplate[]; templates: AfricanStoryTemplate[] } {
  const q = query.trim().toLowerCase()
  if (!q) return { projects: userProjects, templates }

  const matches = (item: AfricanStoryTemplate) =>
    item.title.toLowerCase().includes(q) ||
    item.category.toLowerCase().includes(q) ||
    item.excerpt.toLowerCase().includes(q) ||
    item.speakers.some((s) => s.name.toLowerCase().includes(q))

  return {
    projects: userProjects.filter(matches),
    templates: templates.filter(matches),
  }
}

export function createBlankStoryProject(title = 'Untitled Audio Story'): AfricanStoryTemplate {
  const id = `story-${Date.now()}`
  return {
    id,
    title,
    shortTitle: title.length > 18 ? `${title.slice(0, 16)}...` : title,
    category: 'Custom Project',
    badge: 'My Project',
    excerpt: 'Start writing multi-speaker dialogue, podcasts, or lessons with inline pacing tags.',
    soundscape: 'harmattan',
    durationLabel: '0:20',
    isTemplate: false,
    updatedAt: 'Just now',
    speakers: [AFRICAN_STORY_SPEAKERS.tunde, AFRICAN_STORY_SPEAKERS.zainab],
    sampleNarration:
      'Welcome to your new Pictura Audio Story. Tap any paragraph to edit or insert expressive tags.',
    chapters: [
      {
        id: `${id}-ch1`,
        title: 'Chapter 1: Opening Scene',
        blocks: [
          {
            id: `${id}-b1`,
            speakerId: 'tunde',
            text: 'Warm evening air drifted over the courtyard as the studio tape began to roll. [pause] Every voice had a story waiting to be told.',
          },
          {
            id: `${id}-b2`,
            speakerId: 'zainab',
            text: '[soft] Start from the very beginning—we are listening.',
          },
        ],
      },
    ],
  }
}

export function stripStoryTagsForSpeech(text: string): string {
  return text
    .replace(/\[pause\]/gi, ' ... ')
    .replace(/\[long pause\]/gi, ' ...... ')
    .replace(/\[[^\]]{1,48}\]/g, '')
    .replace(/<\/?[a-zA-Z\s-]{2,24}>/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/**
 * Synthesizes a distinct, rich African-inspired studio acoustic bed (kora/kalimba pentatonic plucks + warm pad)
 * as a real playable WAV buffer so every single sample has unmistakable, musical, downloadable audio.
 */
export function renderAfricanSampleWav(
  soundscape: AfricanStoryTemplate['soundscape'],
  durationSec = 8,
  sampleRate = 22050
): Uint8Array {
  const safeDuration = Math.min(14, Math.max(3, durationSec))
  const length = Math.floor(safeDuration * sampleRate)
  const samples = new Float32Array(length)

  // Distinct pentatonic scales & tempos per African story sample
  const config = {
    harmattan: {
      // Moody minor pentatonic (D minor — mystery atmosphere)
      notes: [293.66, 349.23, 392.0, 440.0, 523.25, 440.0, 349.23, 293.66],
      stepSec: 0.52,
      droneHz: 146.83,
      shimmerHz: 220.0,
    },
    sahel: {
      // Warm golden Kora-inspired G major pentatonic
      notes: [392.0, 440.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0],
      stepSec: 0.44,
      droneHz: 196.0,
      shimmerHz: 293.66,
    },
    'lagos-night': {
      // Smooth late-night Lagos neo-soul Rhodes progression
      notes: [261.63, 311.13, 392.0, 466.16, 523.25, 466.16, 392.0, 311.13],
      stepSec: 0.62,
      droneHz: 130.81,
      shimmerHz: 196.0,
    },
    'benin-brass': {
      // Deep resonant bronze bell & percussion cadence
      notes: [220.0, 261.63, 329.63, 392.0, 440.0, 329.63, 293.66, 220.0],
      stepSec: 0.56,
      droneHz: 110.0,
      shimmerHz: 164.81,
    },
  }[soundscape]

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate
    const fadeEnv = Math.min(1, t / 0.2) * Math.min(1, (safeDuration - t) / 0.45)

    // Warm resonant bass drone pad
    const pad =
      (Math.sin(2 * Math.PI * config.droneHz * t) * 0.16 +
        Math.sin(2 * Math.PI * config.shimmerHz * t) * 0.09) *
      (0.85 + 0.15 * Math.sin(2 * Math.PI * 0.35 * t))

    // Plucked kora / kalimba harmonic melody
    const stepIdx = Math.floor(t / config.stepSec)
    const localT = t - stepIdx * config.stepSec
    const noteFreq = config.notes[stepIdx % config.notes.length]
    const pluckEnv = Math.exp(-localT * 5.2) * Math.min(1, localT / 0.008)
    const pluck =
      (Math.sin(2 * Math.PI * noteFreq * localT) * 0.24 +
        Math.sin(2 * Math.PI * noteFreq * 2 * localT) * 0.09 * Math.exp(-localT * 9)) *
      pluckEnv

    // Subtle warm talking-drum pulse on every 2nd step
    const drumCycle = t % (config.stepSec * 2)
    const drumEnv = drumCycle < 0.18 ? Math.exp(-drumCycle * 22) : 0
    const drumFreq = 92 + 38 * Math.exp(-drumCycle * 18)
    const drum = Math.sin(2 * Math.PI * drumFreq * drumCycle) * drumEnv * 0.15

    samples[i] = Math.max(-0.92, Math.min(0.92, (pad + pluck + drum) * fadeEnv))
  }

  return encodeWavFromMonoSamples(samples, sampleRate)
}
