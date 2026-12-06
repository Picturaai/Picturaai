'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { ArrowRight, Layers, Globe, FlaskConical, Cpu, Shield, BarChart3, BookOpen, Microscope, GitBranch, Check, X, MapPin, CircleDollarSign, Image as ImageIcon, Clock, Clapperboard, Music, ChevronDown, Wand2, Lightbulb, Maximize2, Aperture, Type, Bell, Mic2, SlidersHorizontal, Download, Star, CircleDot, Users, Heart, Lock, Pencil } from 'lucide-react'
import { PicturaIcon } from './pictura-logo'
import { AudioPreviewPlayer, type InstrumentalInfo } from './audio-preview-player'
import { VideoPreviewPlayer } from './video-preview-player'
import { GitHubIcon, GitHubStarButton } from './github-star-button'
import { useRepoStats } from '@/hooks/use-repo-stats'
import { formatCompactCount, GITHUB_ISSUES_URL, GITHUB_REPO_URL } from '@/lib/github'
import type { SyncedLyricLine } from '@/lib/media'
import { SeasonalShowcaseSection } from './seasonal-showcase-section'

const showcaseImages = [
  { src: '/images/showcase-hero-1.jpg', label: 'Wildlife', prompt: '"Majestic whale and calf in crystal clear waters"', cropClass: 'scale-[1.36]' },
  { src: '/images/showcase-hero-2.jpg', label: 'Portrait', prompt: '"Japanese samurai master with cherry blossoms"', cropClass: '' },
  { src: '/images/showcase-hero-3.jpg', label: 'Fantasy', prompt: '"Floating islands with waterfalls and ancient temples"', cropClass: '' },
  { src: '/images/showcase-hero-4.jpg', label: 'Product', prompt: '"Futuristic sports car concept, studio lighting"', cropClass: '' },
  { src: '/images/showcase-hero-5.jpg', label: 'Nature', prompt: '"Baby red panda sleeping on snowy branch"', cropClass: '' },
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
    icon: Globe,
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
    icon: Shield,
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

/* Currency map by country code */
const CURRENCY_MAP: Record<string, { symbol: string; code: string; name: string }> = {
  NG: { symbol: '\u20A6', code: 'NGN', name: 'Nigerian Naira' },
  US: { symbol: '$', code: 'USD', name: 'US Dollar' },
  GB: { symbol: '\u00A3', code: 'GBP', name: 'British Pound' },
  EU: { symbol: '\u20AC', code: 'EUR', name: 'Euro' },
  DE: { symbol: '\u20AC', code: 'EUR', name: 'Euro' },
  FR: { symbol: '\u20AC', code: 'EUR', name: 'Euro' },
  ES: { symbol: '\u20AC', code: 'EUR', name: 'Euro' },
  IT: { symbol: '\u20AC', code: 'EUR', name: 'Euro' },
  NL: { symbol: '\u20AC', code: 'EUR', name: 'Euro' },
  IN: { symbol: '\u20B9', code: 'INR', name: 'Indian Rupee' },
  JP: { symbol: '\u00A5', code: 'JPY', name: 'Japanese Yen' },
  CN: { symbol: '\u00A5', code: 'CNY', name: 'Chinese Yuan' },
  KR: { symbol: '\u20A9', code: 'KRW', name: 'Korean Won' },
  BR: { symbol: 'R$', code: 'BRL', name: 'Brazilian Real' },
  CA: { symbol: 'C$', code: 'CAD', name: 'Canadian Dollar' },
  AU: { symbol: 'A$', code: 'AUD', name: 'Australian Dollar' },
  ZA: { symbol: 'R', code: 'ZAR', name: 'South African Rand' },
  KE: { symbol: 'KSh', code: 'KES', name: 'Kenyan Shilling' },
  GH: { symbol: 'GH\u20B5', code: 'GHS', name: 'Ghanaian Cedi' },
  EG: { symbol: 'E\u00A3', code: 'EGP', name: 'Egyptian Pound' },
  AE: { symbol: 'AED', code: 'AED', name: 'UAE Dirham' },
  SA: { symbol: 'SAR', code: 'SAR', name: 'Saudi Riyal' },
  MX: { symbol: 'MX$', code: 'MXN', name: 'Mexican Peso' },
  PH: { symbol: '\u20B1', code: 'PHP', name: 'Philippine Peso' },
  ID: { symbol: 'Rp', code: 'IDR', name: 'Indonesian Rupiah' },
  TH: { symbol: '\u0E3F', code: 'THB', name: 'Thai Baht' },
  PK: { symbol: 'Rs', code: 'PKR', name: 'Pakistani Rupee' },
  BD: { symbol: '\u09F3', code: 'BDT', name: 'Bangladeshi Taka' },
  TR: { symbol: '\u20BA', code: 'TRY', name: 'Turkish Lira' },
  PL: { symbol: 'z\u0142', code: 'PLN', name: 'Polish Zloty' },
  SE: { symbol: 'kr', code: 'SEK', name: 'Swedish Krona' },
  NO: { symbol: 'kr', code: 'NOK', name: 'Norwegian Krone' },
  DK: { symbol: 'kr', code: 'DKK', name: 'Danish Krone' },
  CH: { symbol: 'CHF', code: 'CHF', name: 'Swiss Franc' },
  RU: { symbol: '\u20BD', code: 'RUB', name: 'Russian Ruble' },
  SG: { symbol: 'S$', code: 'SGD', name: 'Singapore Dollar' },
  MY: { symbol: 'RM', code: 'MYR', name: 'Malaysian Ringgit' },
  TZ: { symbol: 'TSh', code: 'TZS', name: 'Tanzanian Shilling' },
}

const DEFAULT_CURRENCY = { symbol: '$', code: 'USD', name: 'US Dollar' }

type GeoInfo = {
  country: string
  countryCode: string
  city: string
  currency: { symbol: string; code: string; name: string }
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
    cover: '/images/showcase-hero-3.jpg',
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
    cover: '/images/showcase-hero-2.jpg',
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
    cover: '/images/showcase-hero-4.jpg',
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

export function Landing() {
  const [activeImage, setActiveImage] = useState(3)
  const [likedShowcase, setLikedShowcase] = useState<Record<number, boolean>>({})
  const [geo, setGeo] = useState<GeoInfo | null>(null)
  const [soundMode, setSoundMode] = useState<SoundMode>('prompt')
  const [soundPrompt, setSoundPrompt] = useState(SOUND_MODES[0].defaultPrompt)
  const [notifyOpen, setNotifyOpen] = useState(false)
  const [notifyEmail, setNotifyEmail] = useState('')
  const [notifyState, setNotifyState] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
  const [notifyMessage, setNotifyMessage] = useState('')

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

  // Auto-detect location with a tight timeout so it never stalls rendering
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 1800)

    const detect = async () => {
      try {
        const res = await fetch('https://ipapi.co/json/', { cache: 'force-cache', signal: controller.signal })
        if (!res.ok) throw new Error('Geo lookup failed')
        const data = await res.json()
        const cc = (data.country_code || '').toUpperCase()
        setGeo({
          country: data.country_name || 'Unknown',
          countryCode: cc,
          city: data.city || '',
          currency: CURRENCY_MAP[cc] || DEFAULT_CURRENCY,
        })
      } catch {
        setGeo({
          country: 'your country',
          countryCode: '',
          city: '',
          currency: DEFAULT_CURRENCY,
        })
      } finally {
        clearTimeout(timer)
      }
    }
    detect()
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [])

  return (
    <>
      {/* Hero - Clean, flat editorial layout */}
      <section className="relative bg-background pt-28 pb-16 md:pt-36 md:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            {/* Announcement banner */}
            <Link
              href="/blog/pi-1-5-turbo"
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
                className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 active:scale-[0.98] sm:w-auto"
              >
                Start Creating
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/about"
                className="inline-flex w-full items-center justify-center rounded-full border border-border bg-background px-7 py-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary sm:w-auto"
              >
                Learn More
              </Link>
            </div>
          </div>

          {/* Interactive Studio Demo Mockup — restored & refined (flat, zero shadows/gradients/blinking dots) */}
          <div className="mx-auto mt-12 max-w-4xl sm:mt-16">
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              {/* Browser & Studio top bar */}
              <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/35 px-3.5 py-2.5 sm:px-5 sm:py-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/12 text-primary">
                    <PicturaIcon size={15} />
                  </div>
                  <span className="hidden text-xs font-semibold text-foreground sm:inline">Pictura Studio</span>
                </div>

                <div className="flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-[11px] font-medium text-muted-foreground">
                  <Lock className="h-3 w-3 text-muted-foreground/75" />
                  <span>picturaai.sbs</span>
                </div>

                <Link
                  href="/studio"
                  className="text-xs font-semibold text-primary transition-opacity hover:opacity-80 whitespace-nowrap shrink-0"
                >
                  Open Studio
                </Link>
              </div>

              {/* Workspace interior */}
              <div className="p-3.5 sm:p-5">
                {/* Active prompt bar + Generate button */}
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-border bg-background px-3.5 py-2.5 sm:py-3">
                    <Pencil className="h-4 w-4 flex-shrink-0 text-primary" />
                    <p className="min-w-0 flex-1 truncate text-xs font-medium text-foreground sm:text-sm">
                      {showcaseImages[activeImage].prompt.replace(/"/g, '')}
                    </p>
                  </div>
                  <Link
                    href="/studio"
                    aria-label="Generate in Pictura Studio"
                    className="inline-flex h-10 flex-shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 active:scale-[0.98] sm:h-11 sm:px-5 sm:text-sm"
                  >
                    <span className="hidden sm:inline">Generate</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                {/* Main showcase image frame */}
                <div className="relative mt-3 aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-secondary sm:mt-4 sm:aspect-[16/10]">
                  <Image
                    key={showcaseImages[activeImage].src}
                    src={showcaseImages[activeImage].src}
                    alt={`${showcaseImages[activeImage].label}: ${showcaseImages[activeImage].prompt.replace(/"/g, '')}`}
                    fill
                    loading="eager"
                    className={`object-cover ${showcaseImages[activeImage].cropClass}`}
                    sizes="(min-width: 1024px) 896px, 100vw"
                    priority
                  />

                  {/* Top-left category badge */}
                  <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                    {showcaseImages[activeImage].label}
                  </span>

                  {/* Top-right working Download & Like buttons */}
                  <div className="absolute right-3 top-3 flex items-center gap-2">
                    <a
                      href={showcaseImages[activeImage].src}
                      download
                      aria-label={`Download ${showcaseImages[activeImage].label} image`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => toggleShowcaseLike(activeImage)}
                      aria-pressed={Boolean(likedShowcase[activeImage])}
                      aria-label={
                        likedShowcase[activeImage]
                          ? `Unlike ${showcaseImages[activeImage].label} image`
                          : `Like ${showcaseImages[activeImage].label} image`
                      }
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                        likedShowcase[activeImage]
                          ? 'bg-foreground text-background'
                          : 'bg-primary text-primary-foreground hover:opacity-90'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${likedShowcase[activeImage] ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Bottom-right Pictura watermark */}
                  <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-foreground/85 px-2.5 py-1.5">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-primary text-primary-foreground">
                      <PicturaIcon size={10} />
                    </span>
                    <span className="text-xs font-medium text-background">Pictura</span>
                  </div>
                </div>

                {/* 5 interactive showcase thumbnails */}
                <div
                  className="mt-3 grid grid-cols-5 gap-2 sm:mt-3.5 sm:gap-2.5"
                  role="tablist"
                  aria-label="Showcase examples"
                >
                  {showcaseImages.slice(0, 5).map((img, i) => {
                    const isActive = i === activeImage
                    return (
                      <button
                        key={img.src}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`View ${img.label} example`}
                        onClick={() => setActiveImage(i)}
                        className={`group relative aspect-square overflow-hidden rounded-xl border transition-all sm:aspect-[4/3] ${
                          isActive
                            ? 'border-primary ring-2 ring-primary'
                            : 'border-border opacity-75 hover:opacity-100'
                        }`}
                      >
                        <Image
                          src={img.src}
                          alt={img.label}
                          fill
                          className={`object-cover ${img.cropClass}`}
                          sizes="(min-width: 640px) 170px, 20vw"
                        />
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Bottom model info bar */}
              <div className="flex items-center justify-between gap-2 border-t border-border bg-secondary/20 px-3.5 py-2.5 text-xs sm:px-5 sm:py-3">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span>
                    <strong className="font-semibold text-foreground">Model:</strong> pi-1.5-turbo
                  </span>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span className="hidden font-mono tabular-nums sm:inline">1024 × 1024</span>
                </div>
                <div className="flex items-center gap-1.5 font-semibold text-primary">
                  <span className="flex h-4 w-4 items-center justify-center rounded bg-primary text-primary-foreground">
                    <PicturaIcon size={10} />
                  </span>
                  <span>Pictura AI</span>
                </div>
              </div>
            </div>

            {/* Clean, evenly aligned stats strip below mockup — fits cleanly on both mobile and desktop */}
            <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:grid-cols-4 sm:gap-4">
              <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <CircleDollarSign className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold leading-tight text-foreground">Free</p>
                  <p className="text-xs text-muted-foreground">Forever</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Clock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold leading-tight text-foreground tabular-nums">10s</p>
                  <p className="text-xs text-muted-foreground">Generation</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold leading-tight text-foreground">HD</p>
                  <p className="text-xs text-muted-foreground">Quality</p>
                </div>
              </div>

              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3 transition-colors hover:border-primary/40"
              >
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <GitHubIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold leading-tight text-foreground">Open</p>
                  <p className="text-xs text-muted-foreground">Source</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Seasonal Celebration Flyer, Card & Logo Studio Showcase */}
      <SeasonalShowcaseSection />

      {/* Features */}
      <section className="border-t border-border/40 bg-secondary/20 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <motion.h2
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              custom={0}
              variants={fadeUp}
              className="text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance"
            >
              Everything you need to create
            </motion.h2>
            <motion.p
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              custom={1}
              variants={fadeUp}
              className="mt-4 text-base text-muted-foreground"
            >
              Powerful AI with a simple interface. No prompt engineering required.
            </motion.p>
          </div>

          <div className="mx-auto mt-16 grid max-w-4xl gap-6 md:grid-cols-3">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-30px' }}
                custom={i + 2}
                variants={fadeUp}
                className="group rounded-2xl border border-border/50 bg-card p-7 transition-colors hover:border-primary/30"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-foreground">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>


      {/* Pictura 2.5 — Video Studio Preview */}
      <section className="relative overflow-hidden border-t border-border/40 py-20 md:py-28">
        {/* Subtle brand glow */}
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(ellipse_60%_60%_at_50%_-10%,var(--primary)/0.10,transparent_70%)]" />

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
              Cinematic video, from a single sentence
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
              Describe a scene and PicturaGen renders a smooth, stylized video — directly inside the same Studio you already use for images.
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
            <div className="relative rounded-2xl border border-border/40 bg-card shadow-2xl shadow-primary/[0.07] overflow-hidden">
              {/* Window chrome — matches Studio header */}
              <div className="flex items-center justify-between gap-2 border-b border-border/40 bg-secondary/30 px-3 py-2.5 sm:px-4 sm:py-3">
                {/* Left: brand + model picker */}
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/15">
                    <PicturaIcon size={12} className="text-primary" />
                  </div>
                  <span className="hidden text-xs font-medium text-foreground sm:inline">Pictura</span>
                  <span className="hidden h-4 w-px bg-border/60 sm:inline-block" />
                  {/* Model pill */}
                  <div className="flex items-center gap-1 rounded-lg border border-border/40 bg-card px-1.5 py-1 text-[10px] font-medium text-foreground sm:gap-1.5 sm:px-2 sm:text-[11px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    <span className="truncate">PicturaGen</span>
                    <span className="rounded bg-primary/10 px-1 py-px text-[8px] font-bold uppercase tracking-wide text-primary sm:text-[9px]">v2.5</span>
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </div>
                </div>

                {/* Center: URL bar */}
                <div className="hidden items-center gap-1.5 rounded-lg border border-border/30 bg-background/60 px-3 py-1 md:flex">
                  <svg className="h-3 w-3 text-muted-foreground/60" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                  <span className="text-[11px] text-muted-foreground">picturaai.sbs/studio</span>
                </div>

                {/* Right: credits pill */}
                <div className="flex items-center gap-1.5 rounded-full border border-border/50 bg-card px-2 py-1 text-[10px] font-medium text-foreground sm:px-2.5 sm:text-[11px]">
                  <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-primary/15" />
                    <span className="absolute inset-[3px] rounded-full bg-primary" />
                  </span>
                  <span>2 left</span>
                  <span className="hidden text-muted-foreground sm:inline">today</span>
                </div>
              </div>

              {/* Mode tabs — exactly mirrors the Studio mode switcher */}
              <div className="flex items-center justify-between gap-2 border-b border-border/30 px-3 py-2.5 sm:px-4">
                <div className="flex items-center gap-1 rounded-lg bg-secondary/60 p-0.5">
                  <span className="rounded-md px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:px-3">Text to Image</span>
                  <span className="rounded-md px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:px-3">Image to Image</span>
                  <span className="rounded-md bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm sm:px-3">Text to Video</span>
                </div>
                <span className="hidden font-mono text-[10px] text-muted-foreground/50 sm:inline">picturagen · video</span>
              </div>

              {/* Output area — real, playable cinematic preview */}
              <VideoPreviewPlayer
                src="/videos/picturagen-preview.mp4"
                poster="/videos/picturagen-preview-poster.jpg"
                seed="42891"
              />

              {/* Prompt input — matches Studio bottom dock */}
              <div className="border-t border-border/40 bg-card p-3 sm:p-4">
                <div className="flex items-center gap-2 rounded-2xl border border-border/50 bg-background px-3 py-2.5 shadow-sm">
                  <Clapperboard className="h-4 w-4 flex-shrink-0 text-primary" />
                  <span className="flex-1 truncate text-xs text-foreground sm:text-sm">
                    Cinematic drone shot over floating temples at golden hour, smooth pan
                  </span>
                  <button
                    type="button"
                    aria-label="Generate"
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Sub-row: rotating suggestion + improve, like Studio */}
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-dashed border-border/50 px-3 py-1.5">
                    <Lightbulb className="h-3 w-3 flex-shrink-0 text-muted-foreground/60" />
                    <span className="truncate text-[11px] text-muted-foreground/70">
                      Try: &quot;Time-lapse of a neon Tokyo street, slow handheld&quot;
                    </span>
                  </div>
                  <span className="hidden flex-shrink-0 items-center gap-1.5 rounded-lg border border-border/50 bg-card px-3 py-1.5 text-[11px] font-medium text-muted-foreground sm:flex">
                    <Wand2 className="h-3 w-3" />
                    Improve
                  </span>
                </div>
              </div>
            </div>

            {/* Caption */}
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Playable demo clip · PicturaGen v2.5 Text to Video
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
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Open Studio
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/models"
              className="inline-flex items-center justify-center rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              Explore models
            </Link>
          </motion.div>
        </div>
      </section>

      {/* PicturaSound — Responsive flat music section (no nested card chrome, no shadows, no gradients, no blinking dots) */}
      <section className="border-t border-border bg-background py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          {/* Header */}
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-primary">
              <Music className="h-3.5 w-3.5" />
              PicturaSound · Coming Soon
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
              Make real songs, from a single prompt
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
              PicturaSound is a standalone studio for AI music. Type lyrics or a vibe and get a full track — vocals, instruments, structure. Use it on its own, or pair it with a PicturaGen video.
            </p>
          </div>

          {/* Interactive mode switcher + metadata row */}
          <div className="mt-10 flex flex-col gap-3 sm:mt-12 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="PicturaSound modes"
              className="grid grid-cols-3 rounded-lg border border-border bg-secondary/50 p-1 sm:inline-flex"
            >
              {SOUND_MODES.map((tab) => {
                const active = soundMode === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSoundModeChange(tab.id)}
                    className={`rounded-md px-2.5 py-2 text-center text-xs font-medium transition-colors sm:px-3.5 ${
                      active
                        ? 'bg-card font-semibold text-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground sm:justify-end sm:gap-3">
              <span className="font-mono">PicturaSound v1</span>
              <span className="h-3.5 w-px bg-border" aria-hidden="true" />
              <span className="font-medium text-foreground">5 free tracks / day</span>
            </div>
          </div>

          {/* Directly mounted responsive AudioPreviewPlayer — switches tracks & modes cleanly per tab */}
          <div className="mt-4" role="tabpanel" aria-label={activeSoundConfig.label}>
            <AudioPreviewPlayer
              src={activeSoundConfig.src}
              title={activeSoundConfig.title}
              subtitle={activeSoundConfig.subtitle}
              credit={activeSoundConfig.credit}
              cover={activeSoundConfig.cover}
              modeLabel={activeSoundConfig.badge}
              waveform={activeSoundConfig.waveform}
              syncedLyrics={activeSoundConfig.syncedLyrics}
              instrumentalInfo={activeSoundConfig.instrumentalInfo}
            />
          </div>

          {/* Interactive prompt / lyrics preview bar */}
          <div className="mt-4 rounded-xl border border-border bg-card p-3 sm:p-4">
            <div className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2">
              <Music className="h-4 w-4 flex-shrink-0 text-primary" />
              <label htmlFor="picturasound-prompt-input" className="sr-only">
                PicturaSound prompt or lyrics
              </label>
              <input
                id="picturasound-prompt-input"
                type="text"
                value={soundPrompt}
                onChange={(e) => setSoundPrompt(e.target.value)}
                placeholder={activeSoundConfig.defaultPrompt}
                className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setNotifyOpen(true)}
                className="flex h-8 flex-shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <span className="hidden sm:inline">Early access</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Try:
              </span>
              {activeSoundConfig.quickPrompts.map((item) => {
                const selected = soundPrompt === item
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setSoundPrompt(item)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    {item}
                  </button>
                )
              })}
            </div>
          </div>

          <p className="mt-3 text-center text-xs text-muted-foreground">
            Playable vocal &amp; instrumental demos · PicturaSound v1, a separate Pictura service for music
          </p>

          {/* Flat hairline-divided capability grid */}
          <div className="mt-12 grid grid-cols-1 overflow-hidden rounded-xl border border-border bg-card divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {[
              {
                Icon: Mic2,
                title: 'Real songs, not loops',
                desc: 'Full-length tracks with verses, choruses, and bridges. Complete song structure with intro and outro.',
                highlight: '2–4 min tracks',
              },
              {
                Icon: SlidersHorizontal,
                title: 'Full creative control',
                desc: 'Adjust mood, tempo, key, instruments, and vocal style. Fine-tune every aspect of your sound.',
                highlight: '10+ parameters',
              },
              {
                Icon: Clapperboard,
                title: 'Perfect for video',
                desc: 'Export audio directly to PicturaGen videos. Sync music to scene changes automatically.',
                highlight: 'Auto-sync',
              },
              {
                Icon: Download,
                title: 'Commercial license',
                desc: 'Download in WAV or MP3. Use tracks in projects, content, and commercial work with clear rights.',
                highlight: 'Royalty-free',
              },
            ].map((f, i) => (
              <div
                key={f.title}
                className={`p-5 ${i >= 2 ? 'sm:border-t sm:border-border lg:border-t-0' : ''} ${
                  i % 2 === 1 ? 'sm:border-l sm:border-border lg:border-l-0' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <f.Icon className="h-4 w-4 text-primary" />
                  <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {f.highlight}
                  </span>
                </div>
                <p className="mt-3.5 text-sm font-semibold text-foreground">{f.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>

          {/* Flat Genre strip — interactive prompt fill */}
          <div className="mt-8 rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <Music className="h-4 w-4 flex-shrink-0 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">Any genre, any style</p>
                <p className="text-xs text-muted-foreground">
                  From lo-fi to orchestral, PicturaSound adapts to your vision
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {['Lo-Fi', 'Hip Hop', 'Electronic', 'Pop', 'Rock', 'Jazz', 'Classical', 'R&B', 'Cinematic', 'Ambient', 'Reggae', 'Country'].map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSoundPrompt(`${genre} track with warm arrangement and dynamic mix`)}
                  className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          {/* Launch notification CTA — real inline waitlist form (replaces broken /sound route) */}
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {notifyOpen ? (
              <form
                onSubmit={handleNotifySubmit}
                className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
                noValidate
              >
                <label htmlFor="picturasound-notify-email" className="sr-only">
                  Email address for PicturaSound launch updates
                </label>
                <input
                  id="picturasound-notify-email"
                  type="email"
                  value={notifyEmail}
                  onChange={(e) => {
                    setNotifyEmail(e.target.value)
                    if (notifyState !== 'idle') setNotifyState('idle')
                  }}
                  placeholder="you@example.com"
                  className="h-11 flex-1 rounded-full border border-border bg-card px-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={notifyState === 'submitting'}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  <Bell className="h-4 w-4" />
                  {notifyState === 'submitting' ? 'Saving...' : 'Notify me'}
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setNotifyOpen(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:w-auto"
              >
                <Bell className="h-4 w-4" />
                Notify me at launch
              </button>
            )}
            <Link
              href="/models"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary sm:w-auto"
            >
              Explore all models
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {notifyMessage && (
            <p
              role="status"
              className={`mt-3 text-center text-xs font-medium ${
                notifyState === 'error' ? 'text-destructive' : 'text-primary'
              }`}
            >
              {notifyMessage}
            </p>
          )}
        </div>
      </section>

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
              Created with Pictura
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
              The Pictura Model Series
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
                desc: 'Our foundational model. Handles text-to-image and image-to-image generation with 1024px output. Optimized for diverse artistic styles and photorealism.',
                specs: ['1024 x 1024', 'Text & Image Input', 'General Purpose'],
              },
              {
                name: 'pi-1.5-turbo',
                label: 'Pictura pi-1.5 Turbo',
                status: 'Active',
                statusColor: 'bg-primary/10 text-primary',
                desc: 'Our latest model with 2x faster inference, higher fidelity details, and improved prompt adherence. Powered by state-of-the-art diffusion technology.',
                specs: ['Up to 2048px', '2x Faster', 'Enhanced Detail'],
              },
              {
                name: 'pi-2.0',
                label: 'Pictura pi-2.0',
                status: 'In Research',
                statusColor: 'bg-muted text-muted-foreground',
                desc: 'Next-generation architecture with multi-modal understanding, style memory, and composable scene generation. A fundamentally new approach to visual synthesis.',
                specs: ['Multi-Modal', 'Style Memory', 'Scene Composition'],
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
                  <h3 className="text-base font-semibold text-foreground">{model.label}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{model.desc}</p>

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
              How Pictura compares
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
                <div className="overflow-hidden rounded-2xl border border-border/50 shadow-lg shadow-primary/5">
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
                    { feature: 'Pricing', pictura: geo ? `${geo.currency.symbol}0 Free` : 'Free', dalle: '$0.04/img', midjourney: '$10/mo', stable: 'Free*', nano: 'Freemium' },
                    { feature: 'Max Resolution', pictura: '1024px', dalle: '1024px', midjourney: '1024px', stable: '1024px', nano: '1024px' },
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
      <section className="border-t border-border/40 bg-gradient-to-b from-primary/[0.02] to-transparent py-20 md:py-28">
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
              <Shield className="h-3 w-3" />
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

            {/* Right: CAPTCHA Preview */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              custom={2}
              variants={fadeUp}
              className="flex items-center justify-center"
            >
              <div className="w-full max-w-xs rounded-xl border border-border bg-card shadow-lg overflow-hidden">
                <div className="p-4 border-b border-border/50 flex items-center gap-3">
                  <PicturaIcon size={28} />
                  <div>
                    <div className="text-sm font-semibold text-foreground"><span className="text-primary">Pictura</span>CAPTCHA</div>
                    <div className="text-[10px] text-muted-foreground">Verify you are human</div>
                  </div>
                </div>
                <div className="p-5 bg-secondary/30">
                  <p className="text-xs text-muted-foreground mb-3">What is 7 + 5?</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[10, 12, 14, 11].map((n) => (
                      <button key={n} className={`py-2 rounded-lg text-sm font-medium border ${n === 12 ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-border text-foreground'}`}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-3 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Protected by Pictura</span>
                  <span>Privacy &middot; Terms</span>
                </div>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            custom={6}
            variants={fadeUp}
            className="mt-10 flex justify-center gap-4"
          >
            <Link
              href="/captcha"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Learn More
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/captcha/signup"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-6 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary/50 transition-colors"
            >
              Get Free Site Key
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Technical Paper / Research Section */}
      <section className="border-t border-border/40 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-4xl">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              custom={0}
              variants={fadeUp}
              className="mx-auto max-w-2xl text-center"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                <Microscope className="h-3 w-3" />
                Research
              </span>
              <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
                How Pictura Works
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                A technical overview of the architecture and methodology behind Pictura.
              </p>
            </motion.div>

            {/* Paper-style abstract card */}
            <motion.article
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              custom={1}
              variants={fadeUp}
              className="mt-12 rounded-2xl border border-border/50 bg-card"
            >
              <div className="border-b border-border/30 px-6 py-5 md:px-8">
                <div className="flex items-start gap-3">
                  <BookOpen className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
                  <div>
                    <h3 className="text-base font-bold text-foreground md:text-lg">
                      Pictura: Multi-Stage Diffusion for High-Fidelity Image Synthesis
                    </h3>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Imoogle Labs &middot; Research Division &middot; 2025
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-6 md:px-8">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Abstract</p>
                <p className="text-sm leading-[1.7] text-foreground">
                  We present Pictura, a multi-stage diffusion-based image generation system designed
                  for high-fidelity visual synthesis from textual and visual prompts. Our architecture
                  introduces a <strong>cascaded pipeline</strong> that combines semantic understanding through
                  transformer-based prompt encoding, style-conditioned latent diffusion for initial synthesis,
                  and a learned super-resolution module for detail refinement. The system employs a
                  novel <strong>adaptive routing mechanism</strong> that dynamically selects specialized sub-networks
                  based on detected content category (portrait, landscape, abstract, architectural), yielding
                  measurable improvements in output coherence. Safety constraints are enforced through an
                  integrated classifier operating in latent space, enabling content moderation without
                  post-generation filtering.
                </p>

                <div className="mt-6">
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Key Contributions</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      { title: 'Cascaded Diffusion Pipeline', desc: 'A three-stage architecture combining semantic encoding, latent diffusion, and learned upscaling for optimal quality-speed trade-offs.' },
                      { title: 'Adaptive Style Routing', desc: 'Content-aware model selection that routes generation through specialized sub-networks based on detected visual category.' },
                      { title: 'Latent-Space Safety', desc: 'An integrated classifier operating on latent representations for efficient real-time content moderation without quality loss.' },
                      { title: 'Edge-Optimized Inference', desc: 'Quantized model variants and CDN-backed delivery enabling sub-second generation at global scale.' },
                    ].map((c) => (
                      <div key={c.title} className="rounded-xl border border-border/30 bg-background p-4">
                        <h4 className="text-xs font-semibold text-foreground">{c.title}</h4>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{c.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6">
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">System Specifications</p>
                  <div className="overflow-hidden rounded-xl border border-border/30">
                    <table className="w-full text-left text-xs">
                      <tbody>
                        {[
                          ['Architecture', 'Cascaded Latent Diffusion with Transformer Encoder'],
                          ['Prompt Encoder', 'Custom CLIP-aligned text encoder (512-dim)'],
                          ['Diffusion Steps', '50-step DDIM sampling with classifier-free guidance'],
                          ['Output Resolution', '1024 x 1024 (pi-1.0)'],
                          ['Safety Layer', 'Latent-space NSFW classifier (99.2% precision)'],
                          ['Inference', 'Optimized via quantization + edge caching'],
                        ].map(([key, val], i) => (
                          <tr key={key} className={i % 2 === 0 ? 'bg-background' : 'bg-secondary/30'}>
                            <td className="whitespace-nowrap px-4 py-2.5 font-medium text-foreground">{key}</td>
                            <td className="px-4 py-2.5 text-muted-foreground">{val}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mt-6 rounded-xl bg-secondary/40 px-4 py-3">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Citation</p>
                  <p className="font-mono text-[11px] leading-relaxed text-muted-foreground">
                    Imoogle Labs (2025). Pictura: Multi-Stage Diffusion for High-Fidelity Image Synthesis. <em>Imoogle Research Technical Report</em>, TR-2025-001.
                  </p>
                </div>
              </div>
            </motion.article>
          </div>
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
                Our Architecture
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
                  { icon: Shield, label: 'Safety & Enhance', desc: 'Content filter & upscaling' },
                  { icon: Globe, label: 'Edge Delivery', desc: 'CDN-backed global output' },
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
                  <div className="absolute top-[17px] left-[36px] right-[36px] h-[3px] overflow-hidden" aria-hidden="true">
                    <div className="h-full w-24 rounded-full bg-gradient-to-r from-transparent via-primary/40 to-transparent animate-[slideWire_3s_ease-in-out_infinite]" />
                  </div>
                  {[
                    { icon: Cpu, label: 'Prompt Analysis', desc: 'NLP parsing' },
                    { icon: Layers, label: 'Model Router', desc: 'Style routing' },
                    { icon: Aperture, label: 'Diffusion', desc: 'Generation' },
                    { icon: Shield, label: 'Safety', desc: 'Filter & enhance' },
                    { icon: Globe, label: 'Delivery', desc: 'CDN output' },
                  ].map((s) => (
                    <div key={s.label} className="relative z-10 flex flex-col items-center gap-2.5 text-center" style={{ width: '18%' }}>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/50 bg-card shadow-sm">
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
                Built in Nigeria,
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
                    value: geo ? `${geo.currency.symbol}0` : 'Free',
                    label: 'Price',
                    sub: geo ? `${geo.currency.code} \u2014 free forever` : 'Always free',
                  },
                  {
                    icon: Maximize2,
                    value: '1024',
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
                    <div className="mt-3 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                      {stat.value}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-foreground/70">{stat.label}</div>
                    <div className="mt-0.5 text-[10px] text-muted-foreground">{stat.sub}</div>
                  </div>
                ))}
              </div>

              {/* Location badge */}
              {geo && geo.countryCode && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                  className="mt-4 inline-flex items-center gap-2 rounded-full border border-border/40 bg-secondary/40 px-3.5 py-1.5"
                >
                  <MapPin className="h-3 w-3 text-primary" />
                  <span className="text-[11px] text-muted-foreground">
                    Detected: <span className="font-medium text-foreground">{geo.city ? `${geo.city}, ` : ''}{geo.country}</span>
                    {' '}&middot; Currency: <span className="font-medium text-foreground">{geo.currency.symbol} {geo.currency.code}</span>
                  </span>
                </motion.div>
              )}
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
            Ready to create amazing visuals?
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-muted-foreground">
            No sign-up required. Open the studio and start generating for free.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              href="/studio"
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
              Pictura is open source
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

