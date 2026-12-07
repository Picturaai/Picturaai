'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Download,
  Languages,
  Loader2,
  Mic,
  Pause,
  Play,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  CURATED_VOICE_PERSONAS,
  EMOTION_TAGS,
  VOICE_LANGUAGES,
  formatDuration,
  insertEmotionTag,
  type VoicePersona,
} from '@/lib/fish-audio'
import { DottedWaveform } from './voice-waveform-svg'
import { AuthModal, type ModalDeveloper } from './auth-modals'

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
    id: 'lagos-golden-hour',
    title: 'Lagos Golden Hour',
    vibe: 'Afro-jazz · Warm Keys',
    bpm: 98,
    prompt: 'Warm Rhodes electric piano, mellow Afrobeats rimshot groove, sunset horns',
    cover: '/images/sound-lagos.jpg',
    src: '/audio/lagos-golden-hour.wav',
    durationLabel: '0:24',
  },
  {
    id: 'midnight-koto',
    title: 'Midnight Koto',
    vibe: 'Lo-fi · Ambient Strings',
    bpm: 82,
    prompt: 'Delicate Japanese koto plucks layered over warm tape hiss and rain ambience',
    cover: '/images/sound-koto.jpg',
    src: '/audio/midnight-koto.wav',
    durationLabel: '0:24',
  },
  {
    id: 'sahara-horizon',
    title: 'Sahara Horizon',
    vibe: 'Cinematic · Orchestral',
    bpm: 74,
    prompt: 'Sweeping desert strings, deep resonant percussion, golden cinematic swell',
    cover: '/images/sound-sahara.jpg',
    src: '/audio/sahara-horizon.wav',
    durationLabel: '0:24',
  },
  {
    id: 'velvet-atelier',
    title: 'Velvet Atelier',
    vibe: 'Neo-Soul · Instrumental',
    bpm: 90,
    prompt: 'Smooth upright bass, brushed snare, warm vintage brass chords',
    cover: '/images/sound-atelier.jpg',
    src: '/audio/velvet-atelier.wav',
    durationLabel: '0:24',
  },
]

type ShowcaseTab = 'tts' | 'clone' | 'stt'

export function PicturaSoundShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('tts')
  const [voices, setVoices] = useState<VoicePersona[]>(CURATED_VOICE_PERSONAS)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(CURATED_VOICE_PERSONAS[0].id)
  const [language, setLanguage] = useState<string>('en')
  const [script, setScript] = useState<string>(
    "I'm fine. Really. (whisper) Go on without me."
  )
  const [showTags, setShowTags] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioTime, setAudioTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null)
  const [mutedPreview, setMutedPreview] = useState(true)

  // Auth state
  const [developer, setDeveloper] = useState<ModalDeveloper | null>(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authSubtitle, setAuthSubtitle] = useState('Log in to enjoy unlimited voice')

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const cardAudioRef = useRef<HTMLAudioElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const getSessionHeaders = (): Record<string, string> => {
    if (typeof window === 'undefined') return {}
    const token = localStorage.getItem('pictura_session')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  useEffect(() => {
    let active = true

    fetch('/api/voice/models')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return
        if (Array.isArray(data?.voices) && data.voices.length > 0) {
          setVoices(data.voices)
        }
      })
      .catch(() => {})

    fetch('/api/developers/auth/session', {
      credentials: 'include',
      headers: getSessionHeaders(),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return
        if (data?.authenticated && data?.developer) {
          setDeveloper(data.developer)
        }
      })
      .catch(() => {})

    return () => {
      active = false
      cardAudioRef.current?.pause()
    }
  }, [])

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  const selectedVoice = voices.find((v) => v.id === selectedVoiceId) || voices[0]

  const requireAuth = (reason = 'Log in to enjoy unlimited voice') => {
    setAuthSubtitle(reason)
    setAuthModalOpen(true)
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

  const handleGenerateAndPlay = async () => {
    if (!developer) {
      requireAuth('Log in to generate and preview studio voices')
      return
    }

    const trimmed = script.trim()
    if (!trimmed) {
      toast.error('Enter your text first.')
      return
    }

    cardAudioRef.current?.pause()
    setPlayingVoiceId(null)
    setGenerating(true)

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...getSessionHeaders(),
        },
        body: JSON.stringify({
          text: trimmed,
          referenceId: selectedVoice?.referenceId,
          model: 's3-pro',
          format: 'mp3',
          speed: 1.0,
        }),
      })

      if (res.status === 401) {
        setDeveloper(null)
        requireAuth('Log in to generate and preview studio voices')
        return
      }

      if (res.ok) {
        const blob = await res.blob()
        const nextUrl = URL.createObjectURL(blob)
        if (audioUrl) URL.revokeObjectURL(audioUrl)
        setAudioUrl(nextUrl)
        setTimeout(() => {
          audioRef.current?.play().catch(() => {})
        }, 50)
        toast.success(`Playing ${selectedVoice.name}`)
        return
      }

      const errData = await res.json().catch(() => ({}))
      toast.error(errData?.error || 'Could not generate studio speech right now.')
    } catch {
      toast.error('Network error while generating speech.')
    } finally {
      setGenerating(false)
    }
  }

  const handleAuditionVoice = async (persona: VoicePersona) => {
    setSelectedVoiceId(persona.id)
    setScript(persona.sampleScript)

    if (!developer) {
      requireAuth(`Log in to preview ${persona.name}'s studio voice`)
      return
    }

    if (playingVoiceId === persona.id) {
      cardAudioRef.current?.pause()
      setPlayingVoiceId(null)
      return
    }

    audioRef.current?.pause()
    setIsPlaying(false)
    setPlayingVoiceId(persona.id)

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...getSessionHeaders(),
        },
        body: JSON.stringify({
          text: persona.sampleScript,
          referenceId: persona.referenceId,
          model: 's3-pro',
          format: 'mp3',
        }),
      })

      if (res.status === 401) {
        setDeveloper(null)
        setPlayingVoiceId(null)
        requireAuth(`Log in to preview ${persona.name}'s studio voice`)
        return
      }

      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const audio = new Audio(url)
        cardAudioRef.current = audio
        audio.onended = () => {
          setPlayingVoiceId(null)
          URL.revokeObjectURL(url)
        }
        audio.onerror = () => setPlayingVoiceId(null)
        await audio.play()
        return
      }

      const errData = await res.json().catch(() => ({}))
      toast.error(errData?.error || 'Could not play studio voice right now.')
      setPlayingVoiceId(null)
    } catch {
      toast.error('Network error while auditioning voice.')
      setPlayingVoiceId(null)
    }
  }

  const toggleMainPlayback = () => {
    if (audioUrl && audioRef.current) {
      if (isPlaying) audioRef.current.pause()
      else audioRef.current.play().catch(() => {})
    }
  }

  const floatingPortraits = CURATED_VOICE_PERSONAS

  return (
    <section id="picturasound" className="border-t border-border/60 bg-background py-16 sm:py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20">
        {/* PART 1: CENTERED HERO + FRAMED 3-TAB INTERACTIVE VOICE CONSOLE */}
        <div className="space-y-8">
          <div className="mx-auto max-w-3xl text-center space-y-5">
            <div className="flex flex-col items-center gap-3">
              <Link
                href="/voice"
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
              The most <span className="text-primary">expressive</span>, emotionally controllable{' '}
              <span className="text-primary">real-time voice</span> model
            </h2>

            <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-muted-foreground">
              Five seconds is easy. Five minutes is the test. Pictura Voice creates natural speech
              that captures the complexity of every conversation, from the first word to the last.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/api-docs"
                prefetch={false}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-border bg-card px-6 text-sm font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
              >
                <span>Voice API Docs</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  if (developer) {
                    window.location.href = '/voice'
                  } else {
                    requireAuth('Log in to enjoy unlimited voice')
                  }
                }}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <span>Get started</span>
              </button>
            </div>
          </div>

          {/* FRAMED 3-TAB INTERACTIVE CARD — SPACIOUS & RESPONSIVE ACROSS ALL VIEWPORTS */}
          <div className="mx-auto max-w-4xl rounded-[26px] sm:rounded-[28px] border border-border bg-[#E8DDD0] p-2 sm:p-3.5">
            {/* Segmented Tab Strip */}
            <div
              role="tablist"
              aria-label="Pictura Voice modes"
              className="grid grid-cols-3 gap-1 rounded-full bg-card/70 p-1 mb-2.5"
            >
              {(
                [
                  { id: 'tts', label: 'Text to Speech' },
                  { id: 'clone', label: 'Voice Cloning' },
                  { id: 'stt', label: 'Speech to Text' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-w-0 truncate rounded-full px-2 sm:px-4 py-2 text-[11px] sm:text-sm font-medium transition-colors ${
                      active
                        ? 'bg-card text-foreground border border-border'
                        : 'text-foreground/70 hover:text-foreground'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {/* Inner Studio Card */}
            <div className="rounded-[20px] sm:rounded-[22px] border border-border bg-card p-4 sm:p-6 md:p-7">
              {activeTab === 'tts' && (
                <div className="space-y-4">
                  {/* Top Pill Selectors: Language + Voice */}
                  <div className="flex flex-col min-[460px]:flex-row flex-wrap items-stretch min-[460px]:items-center gap-2.5">
                    <div className="relative flex items-center w-full min-[460px]:w-auto">
                      <Languages className="pointer-events-none absolute left-3.5 h-4 w-4 text-primary shrink-0" />
                      <label htmlFor="home-voice-lang" className="sr-only">
                        Select language
                      </label>
                      <select
                        id="home-voice-lang"
                        value={language}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                        className="w-full min-[460px]:w-auto h-10 appearance-none rounded-full border border-border bg-background pl-10 pr-9 text-sm font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
                      >
                        {VOICE_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-muted-foreground" />
                    </div>

                    <div className="relative flex items-center rounded-full border border-border bg-background pl-1.5 pr-8 h-10 w-full min-[460px]:w-auto min-w-0">
                      <img
                        src={selectedVoice.avatar}
                        alt={selectedVoice.name}
                        referrerPolicy="no-referrer"
                        className="h-7 w-7 rounded-full object-cover object-top shrink-0"
                      />
                      <label htmlFor="home-voice-speaker" className="sr-only">
                        Select studio voice
                      </label>
                      <select
                        id="home-voice-speaker"
                        value={selectedVoice.id}
                        onChange={(e) => {
                          const next = voices.find((v) => v.id === e.target.value)
                          if (next) {
                            setSelectedVoiceId(next.id)
                            setScript(next.sampleScript)
                          }
                        }}
                        className="w-full min-w-0 truncate appearance-none bg-transparent pl-2 pr-1 text-sm font-medium text-foreground focus:outline-none cursor-pointer"
                      >
                        {voices.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </div>

                  {/* Script Composer */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Enter your own text</p>
                    <label htmlFor="home-voice-script" className="sr-only">
                      Voice script
                    </label>
                    <textarea
                      id="home-voice-script"
                      ref={textareaRef}
                      rows={5}
                      maxLength={4000}
                      value={script}
                      onChange={(e) => setScript(e.target.value)}
                      placeholder="I'm fine. Really. (whisper) Go on without me."
                      className="w-full resize-none rounded-xl border border-transparent bg-background/60 p-3 text-base sm:text-lg leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:border-border focus:bg-background focus:outline-none"
                    />
                  </div>

                  {/* Expandable Expression Tags Row */}
                  {showTags && (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-secondary/40 p-2.5">
                      {EMOTION_TAGS.map((tag) => (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => handleInsertTag(tag.token)}
                          className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary transition-colors"
                        >
                          {tag.token}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Active Streamed Audio Bar */}
                  {audioUrl && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={toggleMainPlayback}
                          aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90"
                        >
                          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                        </button>
                        <DottedWaveform active={isPlaying} bars={18} />
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                          {formatDuration(audioTime)} / {formatDuration(audioDuration)}
                        </span>
                      </div>
                      <a
                        href={audioUrl}
                        download={`pictura-voice-${selectedVoice.id}.mp3`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                    </div>
                  )}

                  {/* Bottom Bar: Tags > | Counter | Generate & play */}
                  <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center justify-between gap-3 pt-3 border-t border-border/70">
                    <div className="flex items-center justify-between min-[480px]:justify-start gap-3">
                      <button
                        type="button"
                        onClick={() => setShowTags((prev) => !prev)}
                        aria-expanded={showTags}
                        className={`inline-flex h-10 items-center gap-1 rounded-full border px-4 text-sm font-medium transition-colors ${
                          showTags
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-background text-foreground hover:bg-secondary'
                        }`}
                      >
                        <span>Tags</span>
                        <ChevronRight
                          className={`h-4 w-4 transition-transform ${showTags ? 'rotate-90' : ''}`}
                        />
                      </button>

                      <span className="font-mono text-xs sm:text-sm tabular-nums text-muted-foreground">
                        <strong className="font-semibold text-foreground">{script.length}</strong>/4000
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleGenerateAndPlay}
                      disabled={generating || !script.trim()}
                      className="w-full min-[480px]:w-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
                    >
                      {generating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <span>Generate &amp; play</span>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'clone' && (
                <div className="py-6 text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary border border-border text-primary">
                    <Mic className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h3 className="text-lg font-semibold text-foreground">
                      Clone any voice in 15 seconds
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Record directly from your microphone or upload a clean clip to train a private reusable studio voice model.
                    </p>
                  </div>
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (developer) {
                          window.location.href = '/voice?tab=clone'
                        } else {
                          requireAuth('Log in to clone your own studio voice')
                        }
                      }}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background hover:opacity-90 transition-opacity"
                    >
                      <Mic className="h-4 w-4" />
                      <span>Start Instant Voice Cloning</span>
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'stt' && (
                <div className="py-6 text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary border border-border text-primary">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h3 className="text-lg font-semibold text-foreground">
                      Studio Speech to Text
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Transcribe recordings, interviews, and podcasts up to 60 minutes with clean punctuation and timestamps.
                    </p>
                  </div>
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (developer) {
                          window.location.href = '/voice?tab=stt'
                        } else {
                          requireAuth('Log in to transcribe audio with Pictura Voice')
                        }
                      }}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background hover:opacity-90 transition-opacity"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Open Transcription Workspace</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <audio
            ref={audioRef}
            src={audioUrl || undefined}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onTimeUpdate={(e) => setAudioTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration)}
            className="hidden"
          />
        </div>

        {/* PART 2: FLOATING CIRCULAR DIVERSE PORTRAIT COLLAGE — "THOUSANDS OF STUDIO VOICES" */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
              <span className="text-primary">2,000,000+</span> Voices
            </p>
            <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground leading-snug">
              Infinite Possibilities with <span className="text-primary">Studio &amp; Community</span> Voices
            </h3>
            <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
              Pictura Voice gives you access to studio-curated and custom voices across every
              language, tone, and culture — ideal for creative storytelling, dynamic commercials,
              voice agents, and immersive audiobooks.
            </p>
            <div className="pt-1 flex flex-wrap gap-2.5">
              <Link
                href="/voice"
                prefetch={false}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
              >
                <span>Explore Voice Library</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Warm Sandstone Rounded Canvas with Floating Varied-Size Circular Diverse Portraits */}
          <div className="lg:col-span-7">
            <div className="relative h-[340px] sm:h-[400px] w-full rounded-[24px] sm:rounded-[28px] border border-border bg-[#F3EAE0] overflow-hidden p-4">
              {/* Subtle geometric arc line */}
              <svg
                aria-hidden="true"
                viewBox="0 0 500 380"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <circle cx="80" cy="40" r="140" fill="none" stroke="#E4D6C5" strokeWidth="1.5" />
                <circle cx="420" cy="340" r="160" fill="none" stroke="#E4D6C5" strokeWidth="1.5" />
              </svg>

              {/* 6 Floating Interactive Circular Portraits (All Skin Tones & Cultures) */}
              {[
                { persona: floatingPortraits[0], pos: 'left-[35%] top-[6%] h-20 w-20 sm:h-28 sm:w-28' },
                { persona: floatingPortraits[1], pos: 'right-[6%] top-[6%] h-16 w-16 sm:h-24 sm:w-24' },
                { persona: floatingPortraits[3], pos: 'right-[5%] top-[34%] h-24 w-24 sm:h-36 sm:w-36' },
                { persona: floatingPortraits[2], pos: 'left-[32%] top-[42%] h-20 w-20 sm:h-28 sm:w-28' },
                { persona: floatingPortraits[5], pos: 'left-[5%] top-[16%] h-16 w-16 sm:h-24 sm:w-24' },
                { persona: floatingPortraits[4], pos: 'left-[6%] bottom-[16%] sm:bottom-[8%] h-20 w-20 sm:h-28 sm:w-28' },
              ].map(({ persona, pos }) => {
                const isSelected = selectedVoiceId === persona.id
                const isPlayingCard = playingVoiceId === persona.id
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => handleAuditionVoice(persona)}
                    aria-label={`Audition ${persona.name} — ${persona.role}`}
                    title={`${persona.name} · ${persona.role}`}
                    className={`group absolute rounded-full overflow-hidden border-[3px] transition-transform hover:scale-105 ${pos} ${
                      isSelected ? 'border-primary z-20' : 'border-card z-10'
                    }`}
                  >
                    <img
                      src={persona.avatar}
                      alt={`${persona.name} — ${persona.role}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                    <span
                      className={`absolute inset-0 flex items-center justify-center bg-foreground/35 text-background transition-opacity ${
                        isPlayingCard ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isPlayingCard ? (
                        <Pause className="h-5 w-5" />
                      ) : (
                        <Play className="h-5 w-5 fill-current ml-0.5" />
                      )}
                    </span>
                  </button>
                )
              })}

              {/* Bottom caption tag */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-4 z-20 max-w-[calc(100%-24px)] truncate rounded-full border border-border bg-card/95 px-3.5 py-1.5 text-xs font-medium text-foreground">
                Click any speaker to audition · {selectedVoice.name}
              </div>
            </div>
          </div>
        </div>

        {/* PART 3: MULTI-MODAL STUDIO SHOWCASE — MATCHING SCREENSHOT 3 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
              All-in-One <span className="text-primary">Studio</span>
            </p>
            <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground leading-snug">
              Create Anything with <span className="text-primary">Pictura&apos;s</span> Image, Video, and Voice Models
            </h3>
            <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
              Pictura pi-1.5 Turbo, PicturaGen Video, and Pictura Voice S3 Pro — all built to work
              together in one unified creative studio.
            </p>
            <div className="flex flex-col items-start gap-2 pt-1">
              {[
                { label: 'AI Voice Studio', href: '/voice' },
                { label: 'AI Video Generator', href: '/studio' },
                { label: 'AI Image Generator', href: '/studio' },
              ].map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  prefetch={false}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/70 px-5 py-2.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  <span>{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-[24px] sm:rounded-[28px] border border-border bg-secondary/50 p-3.5 sm:p-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 items-start">
                <div className="space-y-3 sm:space-y-4">
                  <button
                    type="button"
                    onClick={() => setMutedPreview((m) => !m)}
                    aria-label={mutedPreview ? 'Unmute preview badge' : 'Mute preview badge'}
                    className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-foreground/75 text-background hover:bg-foreground transition-colors"
                  >
                    {mutedPreview ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                  </button>
                  <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-border bg-card">
                    <img
                      src="/images/voice/voice_portrait_elder_woman_1796638255059.jpg"
                      alt="Audiobook studio portrait"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-border bg-card">
                    <img
                      src="/images/deck-architecture.jpg"
                      alt="Pictura generated desert pavilion"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-border bg-card">
                    <img
                      src="/images/voice/voice_portrait_south_asian_man_1796638253888.jpg"
                      alt="Podcast creator portrait"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-1 grid grid-cols-2 sm:grid-cols-1 gap-3 sm:gap-4">
                  <div className="aspect-[4/3] sm:aspect-[3/4] rounded-2xl overflow-hidden border border-border bg-card">
                    <img
                      src="/images/voice/voice_portrait_latina_woman_1796638254739.jpg"
                      alt="Creator voiceover portrait"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-border bg-card">
                    <img
                      src="/images/voice/voice_portrait_black_man_1796638252438.jpg"
                      alt="Documentary voice portrait"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Auth Popup Modal — Triggered when signed-out users click Generate & play or preview a voice */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(dev) => setDeveloper(dev)}
        subtitle={authSubtitle}
      />
    </section>
  )
}
