'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { ArrowRight, Layers, Server, FlaskConical, Cpu, BadgeCheck, Fingerprint, BarChart3, BookOpen, Microscope, GitBranch, Check, X, MapPin, CircleDollarSign, Image as ImageIcon, Clock, Clapperboard, Music, ChevronDown, Wand2, Lightbulb, Maximize2, Aperture, Type, Bell, Mic2, SlidersHorizontal, Download, Star, CircleDot, Users, Heart, Lock, Pencil } from 'lucide-react'
import { PicturaIcon } from './pictura-logo'
import { AudioPreviewPlayer, type InstrumentalInfo } from './audio-preview-player'
import { VideoPreviewPlayer } from './video-preview-player'
import { GitHubIcon, GitHubStarButton } from './github-star-button'
import { SwipePreviewDeck } from './swipe-preview-deck'
import { TrustedByBar } from './partner-logos'
import { PlatformUseCases } from './platform-use-cases'
import { PicturaSoundShowcase } from './picturasound-showcase'
import { SmartCaptcha } from './smart-captcha'
import { CountryCurrencySwitcher } from './country-currency-switcher'
import { useRepoStats } from '@/hooks/use-repo-stats'
import { useGeoPricing } from '@/hooks/use-geo-pricing'
import { formatCompactCount, GITHUB_ISSUES_URL, GITHUB_REPO_URL } from '@/lib/github'
import type { SyncedLyricLine } from '@/lib/media'

const showcaseImages = [
  { src: '/images/deck-fashion.jpg', label: 'Editorial', prompt: '"Sculptural linen drapery under warm sandstone arch, golden hour"', cropClass: '' },
  { src: '/images/deck-supercar.jpg', label: 'Automotive', prompt: '"Matte obsidian electric grand tourer in warm travertine courtyard"', cropClass: '' },
  { src: '/images/deck-architecture.jpg', label: 'Architecture', prompt: '"Sandstone desert pavilion reflected in tranquil twilight pool"', cropClass: '' },
  { src: '/images/deck-stilllife.jpg', label: 'Still Life', prompt: '"Hand-blown smoked amber glass vase with protea on travertine plinth"', cropClass: '' },
  { src: '/images/deck-wildlife.jpg', label: 'Wildlife', prompt: '"Black leopard resting on acacia branch at golden savannah dawn"', cropClass: '' },
  { src: '/images/gallery-brand-logo.jpg', label: 'Logo', prompt: '"Modern luxury skincare brand logo design"', cropClass: '' },
]

const features = [
  {
    icon: Type,
    title: 'Text to Image',
    description: 'Describe any scene, concept, or idea and Pictura generates it in seconds.',
  },
  {
    icon: Layers,
    title: 'Image to Image',
    description: 'Upload a reference and describe transformations to reimagine existing visuals.',
  },
  {
    icon: Heart,
    title: 'Free During Beta',
    description: 'Completely free to use. AI creativity should be accessible to everyone.',
  },
]

const architecture = [
  {
    icon: Cpu,
    title: 'Multi-Model Pipeline',
    description: 'Pictura chains multiple specialized models in a pipeline for optimal quality across different visual styles.',
  },
  {
    icon: BadgeCheck,
    title: 'Safety & Moderation',
    description: 'Built-in content filtering and safety layers ensure responsible generation with every request.',
  },
  {
    icon: BarChart3,
    title: 'Adaptive Resolution',
    description: 'Intelligent resolution scaling that adapts to your content type for the best output quality.',
  },
]

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] } }),
}

type SoundMode = 'prompt' | 'lyrics' | 'instrumental'

interface SoundModeConfig {
  id: SoundMode
  label: string
  badge: string
  src: string
  title: string
  subtitle: string
  credit?: string
  cover: string
  defaultPrompt: string
  quickPrompts: string[]
  waveform: number[]
  syncedLyrics?: SyncedLyricLine[]
  instrumentalInfo?: InstrumentalInfo
}

const SOUND_MODES: SoundModeConfig[] = [
  {
    id: 'prompt',
    label: 'Prompt to Song',
    badge: 'Prompt to Song',
    src: '/audio/come-inside-vocal.mp3',
    title: 'Come Inside',
    subtitle: 'Electro-pop · Full singing vocals & synth beat · 120 BPM',
    credit: 'Vocals: Madam Snowflake (CC BY 3.0)',
    cover: '/images/cover-come-inside.jpg',
    defaultPrompt: 'Dreamy electro-pop anthem with soaring female vocals, warm synth arpeggios, and driving 120 BPM beat',
    quickPrompts: [
      'Dreamy electro-pop anthem with soaring female vocals',
      'Upbeat synth-pop with airy harmonies',
      'Late-night R&B groove with soulful lead vocals',
      'Acoustic indie folk ballad at sunset',
    ],
    waveform: [
      0.38, 0.52, 0.64, 0.48, 0.72, 0.86, 0.68, 0.44, 0.76, 0.58, 0.82, 0.52, 0.66, 0.92, 0.74, 0.48, 0.78, 0.95, 0.62, 0.7,
      0.88, 0.56, 0.74, 0.9, 0.62, 0.84, 0.96, 0.72, 0.54, 0.86, 0.68, 0.78, 0.94, 0.66, 0.5, 0.82, 0.6, 0.72, 0.64, 0.4,
    ],
    syncedLyrics: [
      { time: 0.5, section: 'Intro', text: 'Come inside…' },
      { time: 8.5, section: 'Intro', text: 'Come inside…' },
      { time: 16.0, section: 'Verse 1', text: 'Expand your mind' },
      { time: 23.0, section: 'Verse 1', text: 'Beyond all time' },
      { time: 30.0, section: 'Chorus', text: "Leave it behind, don't try to fight it" },
      { time: 34.0, section: 'Chorus', text: 'Here by my side, with you tonight' },
      { time: 38.5, section: 'Chorus', text: "Don't stay on the outside, on the outside" },
    ],
  },
  {
    id: 'lyrics',
    label: 'Lyrics to Song',
    badge: 'Lyrics to Song',
    src: '/audio/homesick-vocal.mp3',
    title: 'Homesick',
    subtitle: 'Indie pop ballad · Acoustic guitar & airy lead vocals · 74 BPM',
    credit: 'Vocals: Kizzy Lotus & Keytronic (CC BY 3.0)',
    cover: '/images/cover-homesick.jpg',
    defaultPrompt: '[Verse 1] Tell me do you feel lonely out there? Moving in deep space… [Chorus] Take me home',
    quickPrompts: [
      '[Verse 1] Tell me do you feel lonely out there?',
      '[Chorus] Take me home, take me away…',
      '[Verse] City rain tapping on the glass tonight',
      '[Chorus] Hold the light until the morning breaks',
    ],
    waveform: [
      0.26, 0.38, 0.52, 0.44, 0.62, 0.58, 0.42, 0.34, 0.56, 0.68, 0.5, 0.38, 0.6, 0.74, 0.58, 0.4, 0.52, 0.66, 0.48, 0.36,
      0.58, 0.72, 0.62, 0.46, 0.68, 0.84, 0.9, 0.76, 0.62, 0.82, 0.88, 0.74, 0.66, 0.78, 0.64, 0.52, 0.46, 0.38, 0.32, 0.24,
    ],
    syncedLyrics: [
      { time: 1.5, section: 'Verse 1', text: 'Tell me do you feel lonely out there?' },
      { time: 9.5, section: 'Verse 1', text: 'Moving in deep space…' },
      { time: 16.5, section: 'Verse 2', text: "I've seen the flip side of the moon" },
      { time: 23.5, section: 'Verse 2', text: 'I formed the craters on my face' },
      { time: 33.5, section: 'Chorus', text: 'Take me home…' },
      { time: 40.0, section: 'Chorus', text: 'Take me away…' },
    ],
  },
  {
    id: 'instrumental',
    label: 'Instrumental',
    badge: 'Instrumental',
    src: '/audio/midnight-drive-demo.mp3',
    title: 'Midnight Drive',
    subtitle: 'Synthwave · Clean instrumental arrangement · 112 BPM',
    cover: '/images/cover-midnight-drive.jpg',
    defaultPrompt: 'Analog synthwave instrumental with warm bassline, crisp snare, and shimmering pads, 112 BPM',
    quickPrompts: [
      'Analog synthwave instrumental, 112 BPM',
      'Lo-fi study beat with dusty piano & vinyl crackle',
      'Cinematic orchestral strings for film trailer',
      'Minimal ambient soundscape for deep focus',
    ],
    waveform: [
      0.34, 0.56, 0.78, 0.44, 0.68, 0.92, 0.6, 0.36, 0.82, 0.5, 0.72, 0.42, 0.58, 0.85, 0.5, 0.32, 0.65, 0.9, 0.46, 0.56,
      0.75, 0.42, 0.6, 0.8, 0.46, 0.65, 0.88, 0.52, 0.38, 0.74, 0.48, 0.62, 0.86, 0.5, 0.34, 0.7, 0.44, 0.58, 0.82, 0.5,
    ],
    instrumentalInfo: {
      bpm: 112,
      musicalKey: 'A Minor',
      note: 'Pure instrumental track generated with zero vocals — ideal for video scoring, podcasts, or vocal overdubs.',
      stems: [
        { name: 'Analog Synth', role: 'Lead arpeggio' },
        { name: 'Sub Bass', role: 'Low-end pulse' },
        { name: '808 Drums', role: 'Crisp groove' },
        { name: 'Warm Pad', role: 'Wide stereo bed' },
      ],
    },
  },
]

const VIDEO_REELS = [
  {
    id: 'animated',
    label: 'Animated',
    title: 'Floating Sky City',
    duration: '6s · 24fps',
    src: '/videos/picturagen-animated.mp4',
    poster: '/videos/picturagen-animated-poster.jpg',
    seed: '81420',
    prompt:
      'Hand-painted 2D animated floating sandstone island city at golden hour, brass airship gliding slowly past cascading waterfalls',
    suggestion: 'Try: "Stylized cel-shaded train crossing a sunlit cliffside viaduct, parallax pan"',
  },
  {
    id: 'cinematic',
    label: 'Cinematic',
    title: 'Twilight Grand Tourer',
    duration: '6s · 24fps',
    src: '/videos/picturagen-cinematic.mp4',
    poster: '/videos/picturagen-cinematic-poster.jpg',
    seed: '60914',
    prompt:
      'Low-angle tracking shot of a matte obsidian electric grand tourer carving a rain-slicked amber coastal highway at twilight',
    suggestion: 'Try: "Anamorphic night shot of neon rain droplets falling on smoked glass"',
  },
  {
    id: 'editorial',
    label: 'Editorial',
    title: 'Sandstone Pavilion',
    duration: '7s · 24fps',
    src: '/videos/picturagen-editorial.mp4',
    poster: '/videos/picturagen-editorial-poster.jpg',
    seed: '55203',
    prompt:
      'Architectural dolly across a warm travertine desert pavilion dissolving into sculptural linen couture in late-afternoon sun',
    suggestion: 'Try: "Slow macro pan across hand-blown amber glass studio still life"',
  },
  {
    id: 'aerial',
    label: 'Aerial',
    title: 'Floating Temples',
    duration: '12s · 24fps',
    src: '/videos/picturagen-preview.mp4',
    poster: '/videos/picturagen-preview-poster.jpg',
    seed: '42891',
    prompt: 'Cinematic drone shot sweeping over floating temples at golden hour, smooth atmospheric pan',
    suggestion: 'Try: "Slow aerial orbit around misty emerald mountain peaks at sunrise"',
  },
] as const

export function Landing() {
  const { country: geoCountry, formatModelPrice, starterCreditsFormatted } = useGeoPricing()
  const [activeImage, setActiveImage] = useState(3)
  const [activeVideoReelIdx, setActiveVideoReelIdx] = useState(0)
  const [likedShowcase, setLikedShowcase] = useState<Record<number, boolean>>({})
  const [soundMode, setSoundMode] = useState<SoundMode>('prompt')
  const [soundPrompt, setSoundPrompt] = useState(SOUND_MODES[0].defaultPrompt)
  const [notifyOpen, setNotifyOpen] = useState(false)
  const [notifyEmail, setNotifyEmail] = useState('')
  const [notifyState, setNotifyState] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
  const [notifyMessage, setNotifyMessage] = useState('')

  const activeVideoReel = VIDEO_REELS[activeVideoReelIdx] ?? VIDEO_REELS[0]

  const activeSoundConfig = useMemo(
    () => SOUND_MODES.find((m) => m.id === soundMode) ?? SOUND_MODES[0],
    [soundMode]
  )

  const handleSoundModeChange = (nextMode: SoundMode) => {
    setSoundMode(nextMode)
    const config = SOUND_MODES.find((m) => m.id === nextMode)
    if (config) setSoundPrompt(config.defaultPrompt)
  }

  const toggleShowcaseLike = (index: number) => {
    setLikedShowcase((prev) => ({ ...prev, [index]: !prev[index] }))
  }

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = notifyEmail.trim()
    if (!trimmed || !trimmed.includes('@')) {
      setNotifyState('error')
      setNotifyMessage('Please enter a valid email address.')
      return
    }
    setNotifyState('submitting')
    setNotifyMessage('')
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setNotifyState('error')
        setNotifyMessage(data.error || 'Could not save your email. Please try again.')
        return
      }
      setNotifyState('done')
      setNotifyMessage(data.message || 'You are on the PicturaSound launch list.')
      setNotifyEmail('')
    } catch {
      setNotifyState('error')
      setNotifyMessage('Network error. Please try again.')
    }
  }

  // Typewriter phrases - memoized to prevent re-renders
  const heroPhrases = useMemo(() => [
    'stunning visuals',
    'beautiful logos',
    'concept art',
    'product photos',
    'anime characters',
  ], [])
  
  const [phraseIdx, setPhraseIdx] = useState(0)
  const [charIdx, setCharIdx] = useState(heroPhrases[0].length)
  const [isDeleting, setIsDeleting] = useState(false)
  const currentPhrase = heroPhrases[phraseIdx]
  const displayText = currentPhrase.slice(0, charIdx)

  useEffect(() => {
    const typeSpeed = isDeleting ? 30 : 60
    const pauseDelay = !isDeleting && charIdx === currentPhrase.length ? 1800 : isDeleting && charIdx === 0 ? 300 : typeSpeed

    const timeout = setTimeout(() => {
      if (!isDeleting && charIdx === currentPhrase.length) {
        setIsDeleting(true)
      } else if (isDeleting && charIdx === 0) {
        setIsDeleting(false)
        setPhraseIdx((prev) => (prev + 1) % heroPhrases.length)
      } else {
        setCharIdx((prev) => prev + (isDeleting ? -1 : 1))
      }
    }, pauseDelay)

    return () => clearTimeout(timeout)
  }, [charIdx, isDeleting, currentPhrase.length, heroPhrases, phraseIdx])

  useEffect(() => {
    const interval = setInterval(() => setActiveImage((prev) => (prev + 1) % 5), 6000)
    return () => clearInterval(interval)
  }, [])

  return (
    <>
      {/* Hero - Clean, flat editorial layout */}
      <section className="relative bg-background pt-24 pb-12 md:pt-32 md:pb-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            {/* Announcement banner */}
            <Link
              href="/blog/pi-1-5-turbo"
              prefetch={false}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 transition-colors hover:border-primary/40"
            >
              <span className="rounded bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                v2.5
              </span>
              <span className="h-3.5 w-px bg-border" />
              <span className="text-xs text-foreground">
                <span className="font-semibold">Pictura 2.5</span> — video &amp; music are here
              </span>
              <ArrowRight className="h-3 w-3 text-muted-foreground" />
            </Link>

            {/* Headline */}
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-5xl md:text-6xl lg:text-7xl">
              Turn words into
              <br />
              <span className="inline-block min-h-[1.15em] text-primary">
                {displayText || '\u00A0'}
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block w-[2px] bg-primary align-baseline"
                  style={{ height: '0.72em' }}
                />
              </span>
            </h1>

            {/* Subheadline */}
            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-muted-foreground md:text-lg">
              Free, open source AI image generation by Imoogle Labs. Create stunning visuals from text or transform existing images.
            </p>

            {/* CTA buttons */}
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/studio"
                prefetch={false}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 active:scale-[0.98] sm:w-auto"
              >
                Start Creating
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/about"
                prefetch={false}
                className="inline-flex w-full items-center justify-center rounded-full border border-border bg-background px-7 py-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary sm:w-auto"
              >
                Learn More
              </Link>
            </div>
          </div>

          {/* Realistic Swipeable Preview Deck */}
          <SwipePreviewDeck slides={showcaseImages.slice(0, 5)} initialIndex={0} />
        </div>
      </section>

      {/* Trusted by Teams — Official Vercel, AWS, SendPulse Logos */}
      <TrustedByBar />

      {/* Reference-inspired Platform Use Cases — Build, Transform, Connect */}
      <PlatformUseCases />

      {/* Pictura 2.5 — Video Studio Preview */}
      <section className="relative overflow-hidden border-t border-border/60 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          {/* Header */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={0}
            variants={fadeUp}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
              <span className="rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground">v2.5</span>
              Now in Studio
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
              Animated &amp; cinematic <span className="text-primary">video</span>, from a single sentence
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
              Describe a hand-painted animated world or a live-action tracking shot and PicturaGen renders smooth 1280×720 HD video directly inside Studio.
            </p>
          </motion.div>

          {/* Studio mockup — mirrors the real Studio chrome */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={1}
            variants={fadeUp}
            className="mx-auto mt-12 max-w-5xl"
          >
            <div className="relative rounded-2xl border border-border bg-card overflow-hidden">
              {/* Window chrome — matches Studio header */}
              <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-secondary/30 px-3 py-2.5 sm:px-4 sm:py-3">
                {/* Left: brand + model picker */}
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/15">
                    <PicturaIcon size={12} className="text-primary" />
                  </div>
                  <span className="hidden text-xs font-medium text-foreground sm:inline">Pictura</span>
                  <span className="hidden h-4 w-px bg-border/60 sm:inline-block" />
                  {/* Model tag */}
                  <div className="flex items-center gap-1 rounded-lg border border-border bg-card px-1.5 py-1 text-[10px] font-medium text-foreground sm:gap-1.5 sm:px-2 sm:text-[11px]">
                    <span className="truncate">PicturaGen</span>
                    <span className="rounded bg-primary/10 px-1 py-px text-[8px] font-bold uppercase tracking-wide text-primary sm:text-[9px]">v2.5</span>
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </div>
                </div>

                {/* Center: URL bar */}
                <div className="hidden items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1 md:flex">
                  <Lock className="h-3 w-3 text-muted-foreground/60" />
                  <span className="text-[11px] text-muted-foreground">picturaai.sbs/studio</span>
                </div>

                {/* Right: active reel badge */}
                <div className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[10px] font-medium text-foreground sm:text-[11px]">
                  <span className="text-primary font-semibold">{activeVideoReel.label}</span>
                  <span className="hidden text-muted-foreground sm:inline">· {activeVideoReel.duration}</span>
                </div>
              </div>

              {/* Mode tabs — exactly mirrors the Studio mode switcher */}
              <div className="flex items-center justify-between gap-2 border-b border-border/50 px-3 py-2.5 sm:px-4">
                <div className="flex items-center gap-1 rounded-lg bg-secondary/60 p-0.5 overflow-x-auto">
                  <span className="rounded-md px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:px-3 whitespace-nowrap">Text to Image</span>
                  <span className="rounded-md px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:px-3 whitespace-nowrap">Image to Image</span>
                  <span className="rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground sm:px-3 whitespace-nowrap">Text to Video</span>
                </div>
                <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">picturagen-v2.5</span>
              </div>

              {/* Output area — real, playable animated & cinematic HD video preview */}
              <VideoPreviewPlayer
                src={activeVideoReel.src}
                poster={activeVideoReel.poster}
                seed={activeVideoReel.seed}
              />

              {/* Prompt input — synced with active reel */}
              <div className="border-t border-border/60 bg-card p-3 sm:p-4">
                <div className="flex items-center gap-2 rounded-2xl border border-border bg-background px-3 py-2.5">
                  <Clapperboard className="h-4 w-4 flex-shrink-0 text-primary" />
                  <span className="flex-1 truncate text-xs text-foreground sm:text-sm">
                    {activeVideoReel.prompt}
                  </span>
                  <Link
                    href={`/studio?mode=video&prompt=${encodeURIComponent(activeVideoReel.prompt)}`}
                    prefetch={false}
                    aria-label="Try this video prompt in Studio"
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                {/* Sub-row: rotating suggestion + open in studio */}
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-dashed border-border/60 px-3 py-1.5">
                    <Lightbulb className="h-3 w-3 flex-shrink-0 text-muted-foreground/70" />
                    <span className="truncate text-[11px] text-muted-foreground">
                      {activeVideoReel.suggestion}
                    </span>
                  </div>
                  <Link
                    href="/studio"
                    prefetch={false}
                    className="hidden flex-shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[11px] font-medium text-foreground hover:bg-secondary transition-colors sm:flex"
                  >
                    <Wand2 className="h-3 w-3 text-primary" />
                    <span>Open Studio</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Interactive 4-Reel Selector — spacious 2-col on mobile, 4-col on desktop */}
            <div
              role="tablist"
              aria-label="PicturaGen showcase reels"
              className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3"
            >
              {VIDEO_REELS.map((reel, idx) => {
                const isSelected = idx === activeVideoReelIdx
                return (
                  <button
                    key={reel.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveVideoReelIdx(idx)}
                    className={`group overflow-hidden rounded-2xl border p-2 text-left transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border bg-card hover:border-primary/40'
                    }`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-secondary/40">
                      <img
                        src={reel.poster}
                        alt={`${reel.title} — ${reel.label} preview`}
                        className="h-full w-full object-cover"
                      />
                      <span
                        className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-black/65 text-white'
                        }`}
                      >
                        {reel.label}
                      </span>
                    </div>
                    <div className="mt-2 px-1 space-y-0.5">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {reel.title}
                      </p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {reel.duration}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Caption */}
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Interactive HD showcase · Click any reel above to switch between Animated, Cinematic, Editorial, and Aerial renders
            </p>
          </motion.div>

          {/* Feature highlights — replaces the old "two model cards" with three concise points */}
          <div className="mx-auto mt-14 grid max-w-5xl gap-3 sm:grid-cols-3">
            {[
              {
                Icon: Clapperboard,
                title: 'Cinematic motion',
                desc: 'Smart camera moves, scene continuity, and natural lighting baked in.',
              },
              {
                Icon: Maximize2,
                title: 'HD output',
                desc: '1280×720 video clips up to 15 seconds, downloadable instantly.',
              },
              {
                Icon: Wand2,
                title: 'Same Studio',
                desc: 'Same prompt box, history, and gallery you already know.',
              },
            ].map((f, i) => (
              <motion.div
                key={f.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-30px' }}
                custom={i + 2}
                variants={fadeUp}
                className="rounded-2xl border border-border/50 bg-card p-5 transition-colors hover:border-primary/30"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <f.Icon className="h-4 w-4 text-primary" />
                </div>
                <p className="mt-4 text-sm font-semibold text-foreground">{f.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* CTA */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-30px' }}
            custom={5}
            variants={fadeUp}
            className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link
              href="/studio"
              prefetch={false}
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Open Studio
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/models"
              prefetch={false}
              className="inline-flex items-center justify-center rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              Explore models
            </Link>
          </motion.div>
        </div>
      </section>

      {/* PicturaSound — Compact Stability.ai-inspired Nigerian Vibes Showcase */}
      <PicturaSoundShowcase />

      {/* Gallery - Auto-scrolling cards */}
      <section className="py-20 md:py-28 overflow-hidden">
        <div className="mx-auto max-w-7xl px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={0}
            variants={fadeUp}
            className="mx-auto max-w-2xl text-center mb-12"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
              <ImageIcon className="h-3 w-3" />
              Gallery
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
              Created with <span className="text-primary">Pictura</span>
            </h2>
            <p className="mt-4 text-base text-muted-foreground">
              See what's possible with AI-powered image generation
            </p>
          </motion.div>
        </div>

        {/* Lightweight CSS marquee gallery (12 images per row instead of 24) */}
        <div className="relative overflow-hidden">
          <div className="mb-4 flex w-max gap-4 animate-marquee-left">
            {[...showcaseImages, ...showcaseImages].map((img, i) => (
              <div
                key={`row1-${i}`}
                className="group relative aspect-[4/3] w-72 flex-shrink-0 overflow-hidden rounded-xl border border-border bg-card md:w-80"
              >
                <Image
                  src={img.src}
                  alt={img.label}
                  fill
                  loading="lazy"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="320px"
                />
                <div className="absolute inset-x-3 bottom-3 rounded-lg bg-foreground/85 p-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">
                    {img.label}
                  </span>
                  <p className="mt-0.5 line-clamp-1 text-xs text-background">{img.prompt.replace(/"/g, '')}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex w-max gap-4 animate-marquee-right">
            {[...showcaseImages.slice(3), ...showcaseImages.slice(0, 3), ...showcaseImages.slice(3), ...showcaseImages.slice(0, 3)].map((img, i) => (
              <div
                key={`row2-${i}`}
                className="group relative aspect-[4/3] w-72 flex-shrink-0 overflow-hidden rounded-xl border border-border bg-card md:w-80"
              >
                <Image
                  src={img.src}
                  alt={img.label}
                  fill
                  loading="lazy"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="320px"
                />
                <div className="absolute inset-x-3 bottom-3 rounded-lg bg-foreground/85 p-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">
                    {img.label}
                  </span>
                  <p className="mt-0.5 line-clamp-1 text-xs text-background">{img.prompt.replace(/"/g, '')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Models - moved up after Features */}
      <section className="border-t border-border/40 bg-secondary/20 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={0}
            variants={fadeUp}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
              <GitBranch className="h-3 w-3" />
              Model Family
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
              The <span className="text-primary">Pictura</span> Model Series
            </h2>
            <p className="mt-4 text-base text-muted-foreground">
              A family of image generation models built progressively with enhanced capabilities.
            </p>
          </motion.div>

          <div className="mx-auto mt-14 grid max-w-4xl gap-5 md:grid-cols-3">
            {[
              {
                name: 'pi-1.0',
                label: 'Pictura pi-1.0',
                status: 'Active',
                statusColor: 'bg-primary/10 text-primary',
                price: `${formatModelPrice('pi-1.0')} / img`,
                usdNote: '$0.10 USD base',
                desc: 'Our foundational model. Handles text-to-image and image-to-image generation with 1024px output. Optimized for diverse artistic styles and photorealism.',
                specs: ['1024 x 1024', 'Text & Image Input', 'General Purpose'],
              },
              {
                name: 'pi-1.5-turbo',
                label: 'Pictura pi-1.5 Turbo',
                status: 'Active',
                statusColor: 'bg-primary/10 text-primary',
                price: `${formatModelPrice('pi-1.5-turbo')} / img`,
                usdNote: '$0.30 USD base',
                desc: 'Our latest model with 2x faster inference, higher fidelity details, and improved prompt adherence. Powered by state-of-the-art diffusion technology.',
                specs: ['Up to 2048px', '2x Faster', 'Enhanced Detail'],
              },
              {
                name: 'pi-2.0-pro',
                label: 'Pictura pi-2.0 Pro',
                status: 'Active',
                statusColor: 'bg-primary/10 text-primary',
                price: `${formatModelPrice('pi-2.0-pro')} / img`,
                usdNote: '$0.40 USD base',
                desc: 'High-precision architecture with crisp in-image typography, studio packaging fidelity, and composable architectural scene generation.',
                specs: ['Up to 2048px', 'Precision Type', 'Scene Composition'],
              },
            ].map((model, i) => (
              <motion.div
                key={model.name}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-30px' }}
                custom={i + 1}
                variants={fadeUp}
                className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card"
              >
                {/* Status badge */}
                <div className="flex items-center justify-between border-b border-border/30 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <PicturaIcon size={16} />
                    <span className="font-mono text-xs font-bold text-foreground">{model.name}</span>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${model.statusColor}`}>
                    {model.status}
                  </span>
                </div>

                <div className="p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-foreground">{model.label}</h3>
                    <span className="font-mono text-xs font-semibold text-primary whitespace-nowrap tabular-nums">
                      {model.price}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-mono text-muted-foreground">
                    API rate ({geoCountry.currency}) · {model.usdNote}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{model.desc}</p>

                  {/* Spec badges */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {model.specs.map((spec) => (
                      <span key={spec} className="rounded-md bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="border-t border-border/40 bg-secondary/20 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={0}
            variants={fadeUp}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
              <BarChart3 className="h-3 w-3" />
              Comparison
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
              How <span className="text-primary">Pictura</span> compares
            </h2>
            <p className="mt-4 text-base text-muted-foreground">
              See how we stack up against other popular image generation platforms.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={1}
            variants={fadeUp}
            className="mx-auto mt-14 max-w-6xl"
          >
            {/* Scrollable wrapper for mobile */}
            <div className="-mx-6 overflow-x-auto px-6 pb-2 scrollbar-thin">
              <div className="min-w-[800px]">
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  {/* Frosted glass header */}
                  <div className="grid grid-cols-[1.4fr_1fr_1fr_1fr_1fr_1fr] border-b border-border/30 bg-card/80 backdrop-blur-sm">
                    <div className="px-5 py-4 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">Feature</div>
                    <div className="relative flex items-center gap-2 px-5 py-4">
                      {/* Pictura highlight glow */}
                      <div className="absolute inset-0 bg-primary/[0.04]" />
                      <div className="relative flex items-center gap-2">
                        <PicturaIcon size={14} />
                        <span className="text-xs font-bold text-primary">Pictura</span>
                      </div>
                    </div>
                    <div className="px-5 py-4 text-xs font-semibold text-muted-foreground">DALL-E 3</div>
                    <div className="px-5 py-4 text-xs font-semibold text-muted-foreground">Midjourney</div>
                    <div className="px-5 py-4 text-xs font-semibold text-muted-foreground">Stable Diff.</div>
                    <div className="px-5 py-4 text-xs font-semibold text-muted-foreground">Nano Banana</div>
                  </div>

                  {/* Table rows */}
                  {[
                    { feature: `Studio / API (${geoCountry.currency})`, pictura: `${geoCountry.symbol}0 Studio · ${starterCreditsFormatted} API`, dalle: '$0.04/img', midjourney: '$10/mo', stable: 'Free*', nano: 'Freemium' },
                    { feature: 'Max Resolution', pictura: '2048px', dalle: '1024px', midjourney: '1024px', stable: '1024px', nano: '1024px' },
                    { feature: 'Image-to-Image', pictura: true, dalle: false, midjourney: true, stable: true, nano: true },
                    { feature: 'No Sign-Up', pictura: true, dalle: false, midjourney: false, stable: true, nano: false },
                    { feature: 'API Access', pictura: true, dalle: true, midjourney: false, stable: true, nano: true },
                    { feature: 'Safety Filter', pictura: true, dalle: true, midjourney: true, stable: 'Optional', nano: true },
                    { feature: 'Open Source', pictura: 'Planned', dalle: false, midjourney: false, stable: true, nano: false },
                    { feature: 'Daily Free Tier', pictura: 'Unlimited', dalle: 'None', midjourney: 'None', stable: 'Unlimited*', nano: 'Limited' },
                    { feature: 'Speed', pictura: 'Fast', dalle: 'Medium', midjourney: 'Slow', stable: 'Varies', nano: 'Fast' },
                  ].map((row, i) => (
                    <div
                      key={row.feature}
                      className={`group grid grid-cols-[1.4fr_1fr_1fr_1fr_1fr_1fr] transition-colors hover:bg-primary/[0.02] ${
                        i % 2 === 0 ? 'bg-background' : 'bg-secondary/15'
                      } ${i < 8 ? 'border-b border-border/15' : ''}`}
                    >
                      <div className="px-5 py-3.5 text-xs font-medium text-foreground">{row.feature}</div>
                      {[row.pictura, row.dalle, row.midjourney, row.stable, row.nano].map((val, ci) => (
                        <div
                          key={`${row.feature}-${ci}`}
                          className={`relative flex items-center px-5 py-3.5 ${ci === 0 ? '' : ''}`}
                        >
                          {/* Pictura column highlight */}
                          {ci === 0 && <div className="absolute inset-0 bg-primary/[0.03]" />}
                          <div className="relative">
                            {val === true ? (
                              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                ci === 0
                                  ? 'bg-primary/15 text-primary'
                                  : 'bg-primary/10 text-primary/80'
                              }`}>
                                <Check className="h-3 w-3" />
                                Yes
                              </span>
                            ) : val === false ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground/50">
                                <X className="h-3 w-3" />
                                No
                              </span>
                            ) : (
                              <span className={`text-xs ${ci === 0 ? 'font-semibold text-primary' : 'text-muted-foreground'}`}>
                                {val}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Scroll hint on mobile */}
            <p className="mt-2 text-center text-[10px] text-muted-foreground/40 sm:hidden">
              Swipe to see all platforms
            </p>
            <p className="mt-3 text-center text-[10px] text-muted-foreground/50">
              * Stable Diffusion requires self-hosting for unlimited free usage. Comparison as of 2025.
            </p>
          </motion.div>
        </div>
      </section>

      {/* PicturaCAPTCHA Section */}
      <section className="border-t border-border/60 bg-background py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={0}
            variants={fadeUp}
            className="mx-auto max-w-3xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
              <Fingerprint className="h-3 w-3" />
              New Product
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
              Introducing <span className="text-primary">Pictura</span>CAPTCHA
            </h2>
            <p className="mt-4 text-base text-muted-foreground max-w-xl mx-auto">
              A free, privacy-first bot protection service. No tracking, no fees, no limits.
              Protect your forms and APIs with intelligent human verification.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={1}
            variants={fadeUp}
            className="mt-12 grid gap-8 md:grid-cols-2 max-w-4xl mx-auto"
          >
            {/* Left: Features */}
            <div className="space-y-4">
              {[
                { title: '100% Free Forever', desc: 'No pricing tiers, no hidden fees. Free for everyone.' },
                { title: 'Privacy First', desc: 'No tracking cookies, no data collection. Your users stay private.' },
                { title: 'Multiple Challenge Types', desc: 'Math, patterns, words, sequences - keeps bots guessing.' },
                { title: 'Easy Integration', desc: 'Add with just 3 lines of code. Works everywhere.' },
              ].map((f, i) => (
                <motion.div
                  key={f.title}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  custom={i + 2}
                  variants={fadeUp}
                  className="flex gap-4 p-4 rounded-xl border border-border/50 bg-card"
                >
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Check className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{f.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Right: Live Interactive CAPTCHA Widget */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              custom={2}
              variants={fadeUp}
              className="flex flex-col items-center justify-center rounded-2xl border border-border bg-secondary/35 p-6 sm:p-8"
            >
              <SmartCaptcha siteKey="demo" />
              <p className="mt-4 text-center text-xs text-muted-foreground">
                Click the checkbox above to test PicturaCAPTCHA live
              </p>
            </motion.div>
          </motion.div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:mt-10">
            <Link
              href="/captcha"
              prefetch={false}
              className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 sm:h-11 sm:px-6"
            >
              Learn More
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
            <Link
              href="/captcha/signup"
              prefetch={false}
              className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary/60 sm:h-11 sm:px-6"
            >
              Get Free Site Key
            </Link>
          </div>
        </div>
      </section>

      {/* Technical Paper / Research Section */}
      <section className="border-t border-border/50 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={0}
            variants={fadeUp}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-primary">
              <Microscope className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Research &amp; Architecture</span>
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
              How <span className="text-primary">Pictura</span> Works
            </h2>
            <p className="mt-3.5 text-base leading-relaxed text-muted-foreground">
              A technical overview of the cascaded diffusion pipeline and adaptive routing architecture behind Pictura.
            </p>
          </motion.div>

          {/* Wide Editorial Technical Report Card */}
          <motion.article
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={1}
            variants={fadeUp}
            className="mt-12 overflow-hidden rounded-3xl border border-border bg-card"
          >
            {/* Report Header */}
            <div className="border-b border-border px-6 py-6 sm:px-10 sm:py-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <span className="mt-0.5 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border border-border bg-background text-primary">
                    <BookOpen className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl leading-snug">
                      Pictura: Multi-Stage Diffusion for High-Fidelity Image Synthesis
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
                      Imoogle Labs &middot; Research Division &middot; Technical Report TR-2025-001
                    </p>
                  </div>
                </div>
                <span className="self-start whitespace-nowrap font-mono text-xs text-muted-foreground">
                  Published 2025
                </span>
              </div>
            </div>

            {/* Report Body */}
            <div className="divide-y divide-border">
              {/* Abstract */}
              <div className="px-6 py-7 sm:px-10 sm:py-8">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground">Abstract</p>
                <p className="mt-3 max-w-4xl text-sm sm:text-[15px] leading-[1.8] text-foreground/90">
                  We present Pictura, a multi-stage diffusion-based image generation system designed
                  for high-fidelity visual synthesis from textual and visual prompts. Our architecture
                  introduces a <strong className="font-semibold text-foreground">cascaded pipeline</strong> that combines semantic understanding through
                  transformer-based prompt encoding, style-conditioned latent diffusion for initial synthesis,
                  and a learned super-resolution module for detail refinement. The system employs an
                  <strong className="font-semibold text-foreground"> adaptive routing mechanism</strong> that dynamically selects specialized sub-networks
                  based on detected content category (portrait, landscape, abstract, architectural), yielding
                  measurable improvements in output coherence. Safety constraints are enforced through an
                  integrated classifier operating in latent space, enabling content moderation without
                  post-generation filtering.
                </p>
              </div>

              {/* Key Contributions */}
              <div className="px-6 py-7 sm:px-10 sm:py-8">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground">Key Contributions</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:gap-5">
                  {[
                    {
                      num: '01',
                      title: 'Cascaded Diffusion Pipeline',
                      desc: 'A three-stage architecture combining semantic encoding, latent diffusion, and learned upscaling for optimal quality-speed trade-offs.',
                    },
                    {
                      num: '02',
                      title: 'Adaptive Style Routing',
                      desc: 'Content-aware model selection that routes generation through specialized sub-networks based on detected visual category.',
                    },
                    {
                      num: '03',
                      title: 'Latent-Space Safety',
                      desc: 'An integrated classifier operating on latent representations for efficient real-time content moderation without quality loss.',
                    },
                    {
                      num: '04',
                      title: 'Edge-Optimized Inference',
                      desc: 'Quantized model variants and CDN-backed delivery enabling sub-second generation at global scale.',
                    },
                  ].map((c) => (
                    <div
                      key={c.title}
                      className="rounded-2xl border border-border bg-background p-5 sm:p-6"
                    >
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-medium text-primary tabular-nums">{c.num}</span>
                        <h4 className="text-sm font-semibold text-foreground">{c.title}</h4>
                      </div>
                      <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-muted-foreground">
                        {c.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* System Specifications — Spacious responsive grid (never squeezed on mobile or desktop) */}
              <div className="px-6 py-7 sm:px-10 sm:py-8">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground">System Specifications</p>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    ['Architecture', 'Cascaded Latent Diffusion with Transformer Encoder'],
                    ['Prompt Encoder', 'Custom CLIP-aligned text encoder (512-dim)'],
                    ['Diffusion Steps', '50-step DDIM sampling with classifier-free guidance'],
                    ['Output Resolution', 'Up to 2048 × 2048 (pi-1.5-turbo) & 1024px (pi-1.0)'],
                    ['Safety Layer', 'Latent-space moderation classifier (99.2% precision)'],
                    ['Inference Stack', 'Quantized weights with edge CDN delivery'],
                  ].map(([key, val]) => (
                    <div
                      key={key}
                      className="rounded-xl border border-border bg-background px-4 py-3.5"
                    >
                      <dt className="text-xs font-medium text-muted-foreground">{key}</dt>
                      <dd className="mt-1 text-sm font-medium leading-snug text-foreground">{val}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Citation Footer */}
              <div className="bg-secondary/35 px-6 py-5 sm:px-10 sm:py-6">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground">Citation</p>
                <p className="mt-2 font-mono text-xs leading-relaxed text-foreground/80">
                  Imoogle Labs (2025). Pictura: Multi-Stage Diffusion for High-Fidelity Image Synthesis.{' '}
                  <em className="not-italic font-semibold text-foreground">Imoogle Research Technical Report</em>, TR-2025-001.
                </p>
              </div>
            </div>
          </motion.article>
        </div>
      </section>

      {/* Architecture / Pipeline */}
      <section className="border-t border-border/40 bg-secondary/20 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-5xl">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              custom={0}
              variants={fadeUp}
              className="mx-auto max-w-2xl text-center"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                <Cpu className="h-3 w-3" />
                Under the Hood
              </span>
              <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
                Our <span className="text-primary">Architecture</span>
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                Pictura is built on a multi-stage generation pipeline optimized for quality and speed.
              </p>
            </motion.div>

            <div className="mx-auto mt-14 grid max-w-4xl gap-6 md:grid-cols-3">
              {architecture.map((a, i) => (
                <motion.div
                  key={a.title}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: '-30px' }}
                  custom={i + 1}
                  variants={fadeUp}
                  className="rounded-2xl border border-border/50 bg-card p-6"
                >
                  <a.icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-4 text-sm font-semibold text-foreground">{a.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{a.description}</p>
                </motion.div>
              ))}
            </div>

            {/* Pipeline wire diagram */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              custom={4}
              variants={fadeUp}
              className="mt-10 rounded-2xl border border-border/50 bg-card p-6 md:p-8"
            >
              <p className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted-foreground/60">Generation Pipeline</p>

              <div className="flex flex-col md:hidden">
                {[
                  { icon: Cpu, label: 'Prompt Analysis', desc: 'NLP parsing & intent detection' },
                  { icon: Layers, label: 'Model Router', desc: 'Style-optimized model selection' },
                  { icon: Aperture, label: 'Diffusion Engine', desc: 'Multi-pass image generation' },
                  { icon: BadgeCheck, label: 'Safety & Enhance', desc: 'Content filter & upscaling' },
                  { icon: Server, label: 'Edge Delivery', desc: 'CDN-backed global output' },
                ].map((s, i, arr) => (
                  <div key={s.label} className="flex flex-col items-center">
                    <div className="flex w-full items-center gap-4 rounded-xl border border-border/40 bg-background px-4 py-3">
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <s.icon className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{s.label}</p>
                        <p className="text-[11px] text-muted-foreground">{s.desc}</p>
                      </div>
                    </div>
                    {i < arr.length - 1 && (
                      <div className="flex flex-col items-center py-1">
                        <div className="h-4 w-px bg-primary/30" />
                        <svg width="8" height="5" viewBox="0 0 8 5" className="text-primary/30" aria-hidden="true"><path d="M4 5L0 0h8z" fill="currentColor" /></svg>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="hidden md:block">
                <div className="relative flex items-start justify-between">
                  <div className="absolute top-[18px] left-[36px] right-[36px] h-px bg-primary/20" aria-hidden="true" />
                  <div className="absolute top-[17px] left-[36px] right-[36px] h-[2px] overflow-hidden" aria-hidden="true">
                    <div className="h-full w-24 rounded-full bg-primary/35 animate-[slideWire_3s_ease-in-out_infinite]" />
                  </div>
                  {[
                    { icon: Cpu, label: 'Prompt Analysis', desc: 'NLP parsing' },
                    { icon: Layers, label: 'Model Router', desc: 'Style routing' },
                    { icon: Aperture, label: 'Diffusion', desc: 'Generation' },
                    { icon: BadgeCheck, label: 'Safety', desc: 'Filter & enhance' },
                    { icon: Server, label: 'Delivery', desc: 'CDN output' },
                  ].map((s) => (
                    <div key={s.label} className="relative z-10 flex flex-col items-center gap-2.5 text-center" style={{ width: '18%' }}>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card">
                        <s.icon className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground">{s.label}</p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Model Info + Roadmap */}
      <section className="border-t border-border/40 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto grid max-w-5xl gap-12 md:grid-cols-2 md:items-start">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              custom={0}
              variants={fadeUp}
            >
              <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
                Built in <span className="text-primary">Nigeria</span>,
                <br />for the world
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Pictura is the Imoogle Picture Model &mdash; developed by Imoogle Labs, a non-profit AI
                research lab. We believe powerful creative AI should be free and accessible to everyone.
              </p>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                During beta, every user gets unlimited image generations. We are actively improving
                the model and working toward releasing a public API.
              </p>

              {/* Stats cards */}
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {
                    icon: ImageIcon,
                    value: '∞',
                    label: 'Daily Image Limit',
                    sub: 'Free generations',
                  },
                  {
                    icon: CircleDollarSign,
                    value: starterCreditsFormatted,
                    label: 'Free API Credits',
                    sub: `${geoCountry.currency} ($15 USD eq.)`,
                  },
                  {
                    icon: Maximize2,
                    value: '2048',
                    label: 'Max Resolution',
                    sub: 'px output size',
                  },
                  {
                    icon: Clock,
                    value: '<5s',
                    label: 'Generation',
                    sub: 'Average latency',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="group rounded-xl border border-border/50 bg-card p-4 transition-colors hover:border-primary/20"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/8 transition-colors group-hover:bg-primary/15">
                      <stat.icon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="mt-3 text-xl font-bold tracking-tight text-foreground sm:text-2xl tabular-nums">
                      {stat.value}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-foreground/70">{stat.label}</div>
                    <div className="mt-0.5 text-[10px] text-muted-foreground">{stat.sub}</div>
                  </div>
                ))}
              </div>

              {/* Localized country & currency bar */}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-secondary/40 px-3.5 py-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="text-[11px] text-muted-foreground">
                    Region: <span className="font-medium text-foreground">{geoCountry.flag} {geoCountry.name}</span>
                    {' '}&middot; pi-1.0 <span className="font-mono font-medium text-foreground">{formatModelPrice('pi-1.0')}</span>
                    {' '}&middot; pi-1.5 <span className="font-mono font-medium text-foreground">{formatModelPrice('pi-1.5-turbo')}</span>
                  </span>
                </div>
                <CountryCurrencySwitcher variant="compact" />
              </div>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              custom={2}
              variants={fadeUp}
            >
              <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground/60">Roadmap</p>
              <div className="flex flex-col gap-2.5">
                {[
                  { label: 'Beta Launch', status: 'Live', active: true },
                  { label: 'Image-to-Image Support', status: 'Live', active: true },
                  { label: 'Public API Release', status: 'Live', active: true },
                  { label: 'Higher Resolution Output', status: 'In Progress', active: false },
                  { label: 'Style Controls & Presets', status: 'Planned', active: false },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-xl border border-border/50 bg-card px-5 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`h-2 w-2 rounded-full ${item.active ? 'bg-primary' : 'bg-border'}`} />
                      <span className="text-sm font-medium text-foreground">{item.label}</span>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                      item.status === 'Live'
                        ? 'bg-primary/10 text-primary'
                        : item.status === 'In Progress'
                        ? 'bg-accent/15 text-accent-foreground'
                        : item.status === 'Coming Soon'
                        ? 'bg-muted text-muted-foreground'
                        : 'bg-secondary text-muted-foreground'
                    }`}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>



      {/* CTA — clean flat layout, zero blinking dots or continuous blur orbs */}
      <section className="border-t border-border bg-background py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-6 text-center">
          <div className="mx-auto w-fit">
            <PicturaIcon size={48} className="mx-auto" />
          </div>
          <h2 className="mx-auto mt-6 max-w-lg text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
            Ready to create <span className="text-primary">amazing visuals</span>?
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-muted-foreground">
            No sign-up required. Open the studio and start generating for free.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              href="/studio"
              prefetch={false}
              className="group inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
              Open Studio
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Open Source Section */}
      <section className="relative border-t border-border/40 bg-secondary/20 py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            custom={0}
            variants={fadeUp}
            className="mx-auto max-w-2xl text-center"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
              <GitHubIcon className="h-3 w-3" />
              Open Source
            </div>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
              <span className="text-primary">Pictura</span> is open source
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
              Free and open to everyone. Contribute, fork, or run it yourself.
            </p>
            <div className="mt-6">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/20"
              >
                <GitHubIcon className="h-4 w-4" />
                View on GitHub
              </a>
            </div>
          </motion.div>
        </div>
      </section>

    </>
  )
}

