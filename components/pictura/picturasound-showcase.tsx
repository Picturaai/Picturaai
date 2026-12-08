'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Loader2, Pause, Play, Volume2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  VOICE_SHOWCASE_PRESETS,
  computeDotWaveMetrics,
  type VoiceShowcasePreset,
  type VoiceShowcasePresetId,
} from '@/lib/voice-showcase-presets'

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

function DotWaveMeter({
  count,
  active,
  phase,
}: {
  count: number
  active: boolean
  phase: number
}) {
  return (
    <div
      aria-hidden="true"
      className="relative z-10 flex w-full items-center justify-between px-1 py-2"
    >
      {Array.from({ length: count }).map((_, idx) => {
        const { offsetY, scale, opacity } = computeDotWaveMetrics(idx, count, active, phase)
        return (
          <span
            key={idx}
            className={`h-[4px] w-[4px] rounded-full transition-colors duration-200 ${
              active ? 'bg-[#C87941]' : 'bg-[#2A2019]'
            }`}
            style={{
              transform: `translateY(${offsetY}px) scale(${scale})`,
              opacity,
            }}
          />
        )
      })}
    </div>
  )
}

export function PicturaSoundShowcase({ demo = false }: { demo?: boolean } = {}) {
  const [activeId, setActiveId] = useState<VoiceShowcasePresetId | null>(null)
  const [loadingId, setLoadingId] = useState<VoiceShowcasePresetId | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [wavePhase, setWavePhase] = useState(0)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioCacheRef = useRef<Map<VoiceShowcasePresetId, string>>(new Map())
  const rafRef = useRef<number | null>(null)

  const activePreset: VoiceShowcasePreset | null =
    VOICE_SHOWCASE_PRESETS.find((p) => p.id === activeId) || null

  // Animate dot wave strictly while audio is actively playing (and respect reduced motion)
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      return
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) return

    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setWavePhase((prev) => prev + dt * 2.2)
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [isPlaying])

  // Cleanup audio and blob URLs on unmount
  useEffect(() => {
    const cache = audioCacheRef.current
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ''
      }
      cache.forEach((url) => URL.revokeObjectURL(url))
      cache.clear()
    }
  }, [])

  const stopCurrentAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    setIsPlaying(false)
    setProgress(0)
  }

  const handleTogglePreset = async (preset: VoiceShowcasePreset) => {
    // Toggle pause/resume if this preset is already loaded
    if (activeId === preset.id && audioRef.current && audioRef.current.src) {
      if (isPlaying) {
        audioRef.current.pause()
        setIsPlaying(false)
      } else {
        try {
          await audioRef.current.play()
          setIsPlaying(true)
        } catch {
          toast.error('Tap again to start audio playback.')
        }
      }
      return
    }

    // Stop any previously playing preset
    stopCurrentAudio()
    setActiveId(preset.id)
    setLoadingId(preset.id)

    try {
      let objectUrl = audioCacheRef.current.get(preset.id)

      if (!objectUrl) {
        const res = await fetch(
          `/api/voice/showcase-preview?preset=${encodeURIComponent(preset.id)}`,
          { method: 'GET' }
        )

        if (!res.ok) {
          const err = await res.json().catch(() => ({}))
          toast.error(err?.error || 'Could not load this voice sample right now.')
          setLoadingId(null)
          setActiveId(null)
          return
        }

        const blob = await res.blob()
        objectUrl = URL.createObjectURL(blob)
        audioCacheRef.current.set(preset.id, objectUrl)
      }

      if (!audioRef.current) {
        audioRef.current = new Audio()
      }

      const audio = audioRef.current
      audio.src = objectUrl
      audio.currentTime = 0

      audio.ontimeupdate = () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setProgress(Math.min(1, audio.currentTime / audio.duration))
        }
      }

      audio.onended = () => {
        setIsPlaying(false)
        setProgress(0)
      }

      audio.onerror = () => {
        setIsPlaying(false)
        setLoadingId(null)
        toast.error('Unable to play this voice sample.')
      }

      await audio.play()
      setIsPlaying(true)
    } catch {
      toast.error('Network error while loading studio voice sample.')
      setActiveId(null)
      setIsPlaying(false)
    } finally {
      setLoadingId(null)
    }
  }

  if (demo) {
    return (
      <section aria-label="Nigerian voice demo" className="relative mx-auto flex min-h-svh w-full max-w-[432px] flex-col bg-[#FAF7F2] px-5 py-6 text-[#1E1712] sm:my-8 sm:min-h-0 sm:aspect-[9/16] sm:rounded-[28px] sm:shadow-xl">
        <header className="mb-5">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="/favicon.svg" alt="" className="h-8 w-8" />
              <span className="text-xl font-semibold tracking-tight">Pictura</span>
            </div>
            <span className="text-xs font-medium text-[#80502F]">Voice showcase</span>
          </div>
          <h1 className="text-[32px] font-semibold leading-[1.05] tracking-tight">Nigerian voices.<br />Made for your story.</h1>
          <p className="mt-2 text-sm text-[#69584D]">Four voices. A world of possibilities.</p>
        </header>

        <div className="grid grid-cols-2 gap-3">
          {VOICE_SHOWCASE_PRESETS.map((preset) => {
            const playing = activeId === preset.id && isPlaying
            const loading = loadingId === preset.id
            return (
              <article key={preset.id} className="@container relative flex h-[154px] flex-col justify-between overflow-hidden rounded-2xl p-3" style={{ backgroundImage: preset.fallbackGradient }}>
                <img src={preset.backdropImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#FAF7F2]/70 via-transparent to-[#FAF7F2]/30" />
                <h2 className="relative whitespace-nowrap text-[clamp(0.75rem,10cqi,1rem)] font-semibold leading-tight tracking-tight">{preset.title}</h2>
                <div className="relative flex items-center justify-between gap-1 rounded-full bg-[#FAF7F2]/90 py-1 pl-3 pr-1 backdrop-blur-md">
                  <span className="truncate text-xs font-medium">{preset.voiceName}</span>
                  <button
                    type="button"
                    onClick={() => handleTogglePreset(preset)}
                    disabled={Boolean(loadingId)}
                    aria-label={`${loading ? 'Loading' : playing ? 'Pause' : 'Play'} ${preset.title} voice sample`}
                    aria-pressed={playing}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#80502F] shadow-sm transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80502F] disabled:opacity-60"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
                  </button>
                </div>
              </article>
            )
          })}
        </div>

        <div className="flex flex-1 flex-col justify-center py-4" aria-live="polite">
          {activePreset ? (
            <>
              <p className="mb-1 text-xs font-semibold text-[#80502F]">{loadingId ? 'Preparing' : isPlaying ? 'Now playing' : 'Selected'} · {activePreset.voiceName}</p>
              <p className="text-sm leading-relaxed">&ldquo;{activePreset.script}&rdquo;</p>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#E7D5C7]" role="progressbar" aria-label="Sample playback" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-[#C87941] transition-all duration-150" style={{ width: `${progress * 100}%` }} />
              </div>
            </>
          ) : (
            <p className="text-center text-sm leading-relaxed text-[#69584D]">Tap a voice and hear the difference.<br />Support, stories, conversations and more.</p>
          )}
        </div>
        <footer className="flex items-center justify-between gap-3 text-xs text-[#69584D]">
          <span>Created with Pictura Voice</span>
          <span className="font-semibold text-[#80502F]">picturaai.sbs</span>
        </footer>
      </section>
    )
  }

  return (
    <section
      id="picturasound"
      className="border-t border-border/60 bg-background py-14 sm:py-16 md:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Compact Editorial Header — Matches Reference Hierarchy in Pictura's Warm Palette */}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl space-y-1.5">
            <p className="text-sm sm:text-base font-medium tracking-tight text-primary">
              Meet Pictura Voice · Nigerian voices
            </p>
            <h2
              className="font-semibold tracking-tight text-foreground leading-[1.12] text-balance"
              style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)' }}
            >
              Voice AI that doesn&apos;t sound like an AI voice
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/api-docs"
              prefetch={false}
              className="inline-flex h-10 items-center justify-center rounded-full border border-border bg-card px-4 text-xs sm:text-sm font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
            >
              Voice API Docs
            </Link>
            <Link
              href="/voice"
              prefetch={false}
              className="group inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-xs sm:text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <span>Open Voice Studio</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {/* 4 Compact Painterly Voice Archetype Cards */}
        <div className="mt-7 sm:mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VOICE_SHOWCASE_PRESETS.map((preset) => {
            const isActive = activeId === preset.id
            const isCardPlaying = isActive && isPlaying
            const isCardLoading = loadingId === preset.id

            return (
              <article
                key={preset.id}
                style={{ backgroundImage: preset.fallbackGradient }}
                className={`@container group relative flex h-[212px] sm:h-[228px] flex-col justify-between overflow-hidden rounded-[22px] border p-4 sm:p-5 transition-all duration-300 ${
                  isActive
                    ? 'border-primary/70 shadow-sm'
                    : 'border-border/80 hover:border-primary/45'
                }`}
              >
                {/* Nigerian role illustration; decorative beside the visible title. */}
                <img
                  src={preset.backdropImage}
                  alt=""
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />

                {/* Soft Editorial Scrim for Consistent Text Legibility */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF7F2]/45 via-transparent to-[#241B15]/14"
                />

                {/* Top-Left Archetype Title */}
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <h3 className="whitespace-nowrap text-[clamp(0.875rem,8cqi,1.3125rem)] font-medium tracking-tight text-[#1E1712] leading-snug">
                    {preset.title}
                  </h3>
                  {isCardPlaying && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                      <Volume2 className="h-3.5 w-3.5" />
                      Live
                    </span>
                  )}
                </div>

                {/* Middle Signature Dotted Audio-Wave Line */}
                <DotWaveMeter
                  count={preset.dotCount}
                  active={isCardPlaying}
                  phase={wavePhase}
                />

                {/* Bottom Frosted Glass Pill Bar with Traits + Crisp White Play Button */}
                <div className="relative z-10 flex items-center justify-between gap-2.5 rounded-full border border-white/65 bg-[#FAF7F2]/68 pl-4 pr-2 py-2 backdrop-blur-md shadow-[0_2px_12px_rgba(30,23,18,0.06)]">
                  <p className="min-w-0 text-xs font-medium leading-[1.35] text-[#1E1712] line-clamp-2">
                    {preset.traits.join(' · ')}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleTogglePreset(preset)}
                    disabled={Boolean(loadingId)}
                    aria-label={
                      isCardLoading
                        ? `Loading ${preset.title} sample`
                        : isCardPlaying
                          ? `Pause ${preset.title} voice sample`
                          : `Play ${preset.title} voice sample`
                    }
                    className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#1E1712] shadow-sm transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-75 ${
                      isCardPlaying ? 'ring-2 ring-primary/40' : ''
                    }`}
                  >
                    {isCardLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    ) : isCardPlaying ? (
                      <Pause className="h-4 w-4 fill-current text-primary" />
                    ) : (
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
              </article>
            )
          })}
        </div>

        {/* Quiet Live Transcript & Progress Bar when a Sample is Selected */}
        {activePreset && (
          <div className="mt-4 rounded-2xl border border-border bg-card px-4 py-3 sm:px-5 sm:py-3.5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{activePreset.title}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activePreset.voiceName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-primary font-medium">Pictura Voice S3 Pro</span>
                </div>
                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                  &ldquo;{activePreset.script}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <Link
                  href="/voice"
                  prefetch={false}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                >
                  <span>Try your own script</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-all duration-150"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
