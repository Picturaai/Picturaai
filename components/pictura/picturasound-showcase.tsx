'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  AudioLines,
  Captions,
  ChevronDown,
  Download,
  Languages,
  Loader2,
  Mic,
  Pause,
  Play,
  Volume2,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  CURATED_VOICE_PERSONAS,
  EMOTION_TAGS,
  VOICE_LANGUAGES,
  formatDuration,
  insertEmotionTag,
  stripEmotionTagsForBrowserSpeech,
  type VoicePersona,
} from '@/lib/fish-audio'
import { DottedWaveform } from './voice-waveform-svg'

/**
 * Retained for /models page audio gallery compatibility.
 */
export interface SoundTrack {
  id: string
  title: string
  vibe: string
  bpm: number
  prompt: string
  cover: string
  src: string
  durationLabel: string
}

export const SOUND_TRACKS: SoundTrack[] = [
  {
    id: 'come-inside',
    title: 'come inside',
    vibe: 'Vocal Pop',
    bpm: 120,
    prompt:
      'Dreamy electro-pop anthem with expressive lead vocals, warm synth arpeggios, and crisp four-on-the-floor drums.',
    cover: '/images/cover-come-inside.jpg',
    src: '/audio/come-inside-vocal.mp3',
    durationLabel: '0:42',
  },
  {
    id: 'golden-hour',
    title: 'golden hour',
    vibe: 'Afrobeats',
    bpm: 108,
    prompt:
      'Sunlit Afrobeats groove with talking drums, warm Rhodes electric piano, and rhythmic palm-wine guitar.',
    cover: '/images/album-lagos-sunset.jpg',
    src: '/audio/lagos-sunset.mp3',
    durationLabel: '0:19',
  },
  {
    id: 'midnight-log',
    title: 'midnight log',
    vibe: 'Amapiano',
    bpm: 113,
    prompt:
      'Deep late-night Amapiano groove with resonant log drums, lush jazzy chords, and crisp shakers.',
    cover: '/images/album-eko-midnight.jpg',
    src: '/audio/eko-midnight.mp3',
    durationLabel: '0:18',
  },
  {
    id: 'homesick',
    title: 'homesick',
    vibe: 'Indie Vocal',
    bpm: 74,
    prompt:
      'Intimate indie pop ballad with airy vocals, fingerpicked acoustic guitar, and warm analog swells.',
    cover: '/images/cover-homesick.jpg',
    src: '/audio/homesick-vocal.mp3',
    durationLabel: '0:45',
  },
  {
    id: 'palm-shade',
    title: 'palm shade',
    vibe: 'Highlife',
    bpm: 102,
    prompt:
      'Warm West African Highlife with melodic nylon guitar riffs, syncopated clave, and smooth walking bass.',
    cover: '/images/album-palm-wine.jpg',
    src: '/audio/palm-wine-breeze.mp3',
    durationLabel: '0:20',
  },
  {
    id: 'velvet-echo',
    title: 'velvet echo',
    vibe: 'Afro-Soul',
    bpm: 98,
    prompt:
      'Laid-back Alté Afro-Soul with electric piano ninths, swung rim clicks, and delicate kalimba accents.',
    cover: '/images/album-zaria-gold.jpg',
    src: '/audio/zaria-gold.mp3',
    durationLabel: '0:20',
  },
]

/**
 * Homepage Real-Time Voice Model Showcase
 * Redesigned around Pictura's warm cream, espresso, and terracotta flat palette (zero shadows, zero gradients).
 */
export function PicturaSoundShowcase() {
  const [voices, setVoices] = useState<VoicePersona[]>(CURATED_VOICE_PERSONAS)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(CURATED_VOICE_PERSONAS[0].id)
  const [language, setLanguage] = useState<string>('en')
  const [script, setScript] = useState<string>(CURATED_VOICE_PERSONAS[0].sampleScript)
  const [generating, setGenerating] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [playingCardId, setPlayingCardId] = useState<string | null>(null)

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const cardAudioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/voice/models')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.voices) || data.voices.length === 0) return
        setVoices(data.voices)
      })
      .catch(() => {})

    return () => {
      active = false
      cardAudioRef.current?.pause()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  const selectedVoice = voices.find((v) => v.id === selectedVoiceId) || voices[0]

  const handleSelectPersona = (persona: VoicePersona) => {
    setSelectedVoiceId(persona.id)
    setScript(persona.sampleScript)
    setLanguage(persona.language || 'en')
  }

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang)
    const found = VOICE_LANGUAGES.find((l) => l.code === nextLang)
    if (found) setScript(found.sampleText)
  }

  const handleInsertTag = (token: string) => {
    const el = textareaRef.current
    const cursorPos = el ? el.selectionStart : undefined
    const next = insertEmotionTag(script, token, cursorPos)
    setScript(next)
    requestAnimationFrame(() => {
      if (el) {
        el.focus()
        const pos = typeof cursorPos === 'number' ? cursorPos + token.length + 2 : next.length
        el.setSelectionRange(pos, pos)
      }
    })
  }

  const speakBrowserFallback = (textToSpeak: string, persona: VoicePersona, onDone: () => void) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onDone()
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(stripEmotionTagsForBrowserSpeech(textToSpeak))
    utterance.pitch = persona.pitch
    utterance.rate = persona.rate
    utterance.lang = language === 'en' ? 'en-US' : language
    utterance.onend = onDone
    utterance.onerror = onDone
    window.speechSynthesis.speak(utterance)
  }

  const handleGenerate = async () => {
    const trimmed = script.trim()
    if (!trimmed) {
      toast.error('Enter text to synthesize first.')
      return
    }

    cardAudioRef.current?.pause()
    setPlayingCardId(null)
    setGenerating(true)

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          referenceId: selectedVoice?.referenceId,
          model: 's3-pro',
          format: 'mp3',
          speed: 1.0,
        }),
      })

      if (res.ok) {
        const blob = await res.blob()
        const nextUrl = URL.createObjectURL(blob)
        if (audioUrl) URL.revokeObjectURL(audioUrl)
        setAudioUrl(nextUrl)
        setTimeout(() => {
          audioRef.current?.play().catch(() => {})
        }, 50)
        toast.success(`Synthesized with ${selectedVoice.name}`)
        return
      }

      const errData = await res.json().catch(() => ({}))
      if (errData?.code === 'VOICE_ENGINE_NOT_CONFIGURED' || errData?.code === 'FISH_AUDIO_NOT_CONFIGURED') {
        setIsPlaying(true)
        speakBrowserFallback(trimmed, selectedVoice, () => setIsPlaying(false))
        toast.info('Playing instant local voice preview')
        return
      }

      toast.error(errData?.error || 'Could not generate speech right now.')
    } catch {
      toast.error('Network error while generating speech.')
    } finally {
      setGenerating(false)
    }
  }

  const handleQuickAudition = async (persona: VoicePersona, e: React.MouseEvent) => {
    e.stopPropagation()

    if (playingCardId === persona.id) {
      cardAudioRef.current?.pause()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      setPlayingCardId(null)
      return
    }

    audioRef.current?.pause()
    setIsPlaying(false)
    handleSelectPersona(persona)
    setPlayingCardId(persona.id)

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: persona.sampleScript,
          referenceId: persona.referenceId,
          model: 's3-pro',
          format: 'mp3',
        }),
      })

      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const audio = new Audio(url)
        cardAudioRef.current = audio
        audio.onended = () => {
          setPlayingCardId(null)
          URL.revokeObjectURL(url)
        }
        audio.onerror = () => setPlayingCardId(null)
        await audio.play()
        return
      }
    } catch {
      // Fallback to local preview
    }

    speakBrowserFallback(persona.sampleScript, persona, () => setPlayingCardId(null))
  }

  const toggleMainPlayback = () => {
    if (audioUrl && audioRef.current) {
      if (isPlaying) audioRef.current.pause()
      else audioRef.current.play().catch(() => {})
      return
    }
    if (isPlaying && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setIsPlaying(false)
    }
  }

  const featuredVoices = CURATED_VOICE_PERSONAS

  return (
    <section id="picturasound" className="border-t border-border/60 bg-background py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        {/* Centered Editorial Voice Hero Header */}
        <div className="mx-auto max-w-3xl text-center space-y-5">
          <div className="flex flex-col items-center gap-3">
            <Link
              href="/voice-studio"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card p-1 pl-4 text-xs font-medium text-foreground hover:border-primary/50 transition-colors"
            >
              <span>Try</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 font-semibold text-foreground">
                S3 Pro
                <ArrowRight className="h-3.5 w-3.5 text-primary" />
              </span>
            </Link>

            <Link
              href="/voice"
              prefetch={false}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>or open Voice Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <h2
            className="font-semibold tracking-tight text-foreground leading-[1.08]"
            style={{
              fontSize: 'clamp(2rem, 4.2vw, 3.35rem)',
              textWrap: 'balance',
            }}
          >
            The most expressive, emotionally controllable real-time voice model
          </h2>

          <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-muted-foreground">
            Five seconds is easy. Five minutes is the test. Pictura Voice creates natural speech
            that captures the warmth, rhythm, and subtle emotion of every conversation — from the
            first word to the last.
          </p>
        </div>

        {/* Interactive Real-Time Voice Demo Card */}
        <div className="mx-auto mt-10 max-w-5xl rounded-3xl border border-border bg-card overflow-hidden">
          {/* Top Bar: Language Picker (with Languages icon) + Selected Voice + Quick Mode Links */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/35 px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex items-center">
                <Languages className="pointer-events-none absolute left-3.5 h-4 w-4 text-primary" />
                <label htmlFor="home-voice-language" className="sr-only">
                  Select voice language
                </label>
                <select
                  id="home-voice-language"
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="h-10 appearance-none rounded-full border border-border bg-background pl-10 pr-9 text-sm font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
                >
                  {VOICE_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label === lang.nativeName
                        ? lang.label
                        : `${lang.label} (${lang.nativeName})`}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background pl-1.5 pr-4 h-10">
                <img
                  src={selectedVoice.avatar}
                  alt={selectedVoice.name}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-full object-cover object-top shrink-0"
                />
                <span className="text-sm font-medium text-foreground whitespace-nowrap">
                  {selectedVoice.name}
                </span>
                <span className="hidden sm:inline text-xs text-muted-foreground">
                  · {selectedVoice.role}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="font-mono text-foreground font-medium">s3-pro</span>
              <span aria-hidden="true">·</span>
              <span>Sub-150ms streaming</span>
            </div>
          </div>

          {/* Script Composer + Inline Expression Tags */}
          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <label htmlFor="home-voice-script" className="sr-only">
                Voice script
              </label>
              <textarea
                ref={textareaRef}
                id="home-voice-script"
                rows={3}
                value={script}
                onChange={(e) => setScript(e.target.value)}
                maxLength={4000}
                placeholder="Type anything to speak... Click an expression tag below like (excited) or (whisper)."
                className="w-full rounded-2xl border border-border bg-background p-4 text-sm sm:text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-y"
              />
            </div>

            {/* Emotion / Delivery Tag Chips */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground mr-1">Expression:</span>
                {EMOTION_TAGS.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleInsertTag(tag.token)}
                    className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary transition-colors whitespace-nowrap shrink-0"
                  >
                    {tag.token}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {script.length} / 4000
              </span>
            </div>

            {/* Playback Bar & Primary Generate Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border pt-4">
              <div className="flex items-center gap-3 min-w-0">
                {audioUrl || isPlaying ? (
                  <>
                    <button
                      type="button"
                      onClick={toggleMainPlayback}
                      aria-label={isPlaying ? 'Pause generated voice' : 'Play generated voice'}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90 transition-opacity"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 ml-0.5" />
                      )}
                    </button>
                    <DottedWaveform active={isPlaying} bars={20} />
                    {audioUrl && (
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {formatDuration(currentTime)} / {formatDuration(duration)}
                      </span>
                    )}
                    {audioUrl && (
                      <a
                        href={audioUrl}
                        download={`pictura-voice-${selectedVoice.id}.mp3`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        MP3
                      </a>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Volume2 className="h-4 w-4 text-primary shrink-0" />
                    <span>
                      {selectedVoice.name} · {selectedVoice.traits.join(' · ')}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating || !script.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 h-11 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Synthesizing...
                  </>
                ) : (
                  <>
                    <AudioLines className="h-4 w-4" />
                    Generate Speech
                  </>
                )}
              </button>
            </div>
          </div>

          {audioUrl && (
            <audio
              ref={audioRef}
              src={audioUrl}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              className="hidden"
            />
          )}
        </div>

        {/* Curated Diverse Studio Voices Grid — All Skin Tones & Styles */}
        <div className="mx-auto mt-10 max-w-5xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">
              Select a studio voice to audition instantly
            </p>
            <Link
              href="/voice-studio"
              prefetch={false}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <span>Browse all studio voices</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {featuredVoices.map((persona) => {
              const isSelected = persona.id === selectedVoice.id
              const isCardPlaying = playingCardId === persona.id
              return (
                <div
                  key={persona.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectPersona(persona)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleSelectPersona(persona)
                    }
                  }}
                  className={`group rounded-2xl border bg-card overflow-hidden transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isSelected ? 'border-primary' : 'border-border hover:border-foreground/40'
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-secondary">
                    <img
                      src={persona.avatar}
                      alt={`${persona.name} — ${persona.role}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <button
                      type="button"
                      onClick={(e) => handleQuickAudition(persona, e)}
                      aria-label={
                        isCardPlaying
                          ? `Pause ${persona.name}`
                          : `Play ${persona.name} voice sample`
                      }
                      className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90 transition-opacity"
                    >
                      {isCardPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 ml-0.5" />
                      )}
                    </button>
                  </div>
                  <div className="p-3 space-y-0.5">
                    <p className="text-xs font-semibold text-foreground truncate">{persona.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{persona.role}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 4 Core Voice Capabilities — Fitting Domain Icons Only */}
        <div className="mx-auto mt-10 max-w-5xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: AudioLines,
              title: 'Text to Speech',
              desc: 'Inline emotion cues, natural breathing, and sub-150ms response.',
            },
            {
              icon: Mic,
              title: 'Instant Cloning',
              desc: 'Capture any speaker timbre from 15 seconds of clean audio.',
            },
            {
              icon: Captions,
              title: 'Speech to Text',
              desc: 'Accurate punctuation and word-level timestamps up to 60 minutes.',
            },
            {
              icon: Languages,
              title: '30+ Languages',
              desc: 'Switch languages mid-sentence while keeping the exact same voice.',
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Bottom CTA Row */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/voice-studio"
            prefetch={false}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 h-11 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            Open Voice Studio
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/docs"
            prefetch={false}
            className="inline-flex items-center justify-center rounded-full border border-border bg-card px-6 h-11 text-sm font-semibold text-foreground hover:bg-secondary transition-colors whitespace-nowrap shrink-0"
          >
            Read Voice API Docs
          </Link>
        </div>
      </div>
    </section>
  )
}
