'use client'

import React, { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Loader2, Pause, Play } from 'lucide-react'
import {
  VOICE_SHOWCASE_PRESETS,
  type VoiceShowcasePreset,
  type VoiceShowcasePresetId,
} from '@/lib/voice-showcase-presets'
import {
  buildTranscriptTiming,
  clampSeek,
  computePeaks,
  formatClock,
  getActiveWordIndex,
} from '@/lib/voice-showcase-audio'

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

/** Bars drawn in the waveform; peaks are computed from the decoded sample. */
const PEAK_BARS = 64
const SEEK_STEP_SECONDS = 2

type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused'

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    setReduced(query.matches)
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])
  return reduced
}

/** Three bars that bounce while a voice plays; static when motion is reduced. */
function EqBars({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`pictura-eq inline-flex h-3.5 items-end gap-[2px] ${className}`}>
      <span className="w-[3px] rounded-full bg-current" />
      <span className="w-[3px] rounded-full bg-current" />
      <span className="w-[3px] rounded-full bg-current" />
    </span>
  )
}

function Waveform({
  peaks,
  progress,
  status,
  currentTime,
  duration,
  label,
  onSeek,
}: {
  peaks: number[] | undefined
  progress: number
  status: PlaybackStatus
  currentTime: number
  duration: number
  label: string
  onSeek: (seconds: number) => void
}) {
  const ready = Boolean(peaks) && duration > 0
  const bars = peaks ?? Array.from({ length: PEAK_BARS }, () => 0)
  const height = 48

  const seekFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!ready) return
    const rect = event.currentTarget.getBoundingClientRect()
    const fraction = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0
    onSeek(clampSeek(fraction * duration, duration))
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!ready) return
    const map: Record<string, number> = {
      ArrowRight: currentTime + SEEK_STEP_SECONDS,
      ArrowUp: currentTime + SEEK_STEP_SECONDS,
      ArrowLeft: currentTime - SEEK_STEP_SECONDS,
      ArrowDown: currentTime - SEEK_STEP_SECONDS,
      Home: 0,
      End: duration,
    }
    if (event.key in map) {
      event.preventDefault()
      onSeek(clampSeek(map[event.key], duration))
    }
  }

  return (
    <div
      role="slider"
      tabIndex={ready ? 0 : -1}
      aria-label={label}
      aria-disabled={!ready}
      aria-valuemin={0}
      aria-valuemax={ready ? Math.round(duration) : 0}
      aria-valuenow={ready ? Math.round(currentTime) : 0}
      aria-valuetext={ready ? `${formatClock(currentTime)} of ${formatClock(duration)}` : 'Not loaded'}
      onPointerDown={seekFromPointer}
      onKeyDown={onKeyDown}
      data-ready={ready}
      className={`relative h-12 w-full touch-none select-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card ${
        ready ? 'cursor-pointer' : ''
      } ${status === 'loading' ? 'motion-safe:animate-pulse' : ''}`}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${bars.length * 4} ${height}`}
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        {bars.map((peak, i) => {
          const barHeight = ready ? Math.max(3, peak * (height - 4)) : 3
          const played = ready && (i + 0.5) / bars.length <= progress
          return (
            <rect
              key={i}
              x={i * 4 + 0.8}
              y={(height - barHeight) / 2}
              width={2.4}
              height={barHeight}
              rx={1.2}
              className={played ? 'fill-primary' : ready ? 'fill-foreground/20' : 'fill-foreground/12'}
            />
          )
        })}
      </svg>
      {ready && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 rounded-full bg-primary"
          style={{ left: `${progress * 100}%` }}
        />
      )}
    </div>
  )
}

function Transcript({ script, progress, started }: { script: string; progress: number; started: boolean }) {
  const words = useMemo(() => buildTranscriptTiming(script), [script])
  const active = started ? getActiveWordIndex(words, progress) : -1

  return (
    <blockquote className="text-[15px] leading-[1.65] sm:text-base" aria-label={`Script: ${script}`}>
      <span aria-hidden="true">
        {words.map((word, i) => {
          const tone = !started
            ? 'text-foreground/80'
            : i < active
              ? 'text-foreground'
              : i === active
                ? 'rounded-[4px] bg-primary/12 text-primary'
                : 'text-foreground/35'
          return (
            <Fragment key={i}>
              <span
                data-word-state={!started ? 'idle' : i < active ? 'spoken' : i === active ? 'current' : 'upcoming'}
                className={`transition-colors duration-200 motion-reduce:transition-none ${tone}`}
              >
                {word.text}
              </span>{' '}
            </Fragment>
          )
        })}
      </span>
    </blockquote>
  )
}

function StatusPill({ status, voiceName }: { status: PlaybackStatus; voiceName: string }) {
  const text =
    status === 'loading'
      ? `Generating ${voiceName}'s sample`
      : status === 'playing'
        ? 'Now playing'
        : status === 'paused'
          ? 'Paused'
          : 'Ready to play'
  return (
    <p
      aria-live="polite"
      className={`inline-flex items-center gap-2 text-xs font-semibold ${
        status === 'playing' || status === 'loading' ? 'text-primary' : 'text-muted-foreground'
      }`}
    >
      {status === 'loading' ? (
        <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
      ) : status === 'playing' ? (
        <EqBars />
      ) : (
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      )}
      {text}
    </p>
  )
}

function VoiceChips({ preset }: { preset: VoiceShowcasePreset }) {
  return (
    <ul aria-label="Voice details" className="flex flex-wrap gap-1.5">
      <li className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
        {preset.accent}
      </li>
      {preset.traits.map((trait) => (
        <li key={trait} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
          {trait}
        </li>
      ))}
    </ul>
  )
}

/** All four illustrations stacked so switching voices cross-fades instead of popping. */
function StageArt({
  selectedId,
  playing,
  className,
  imageClassName = 'object-[66%_0%]',
  children,
}: {
  selectedId: VoiceShowcasePresetId
  playing: boolean
  className: string
  imageClassName?: string
  children?: React.ReactNode
}) {
  const selected = VOICE_SHOWCASE_PRESETS.find((p) => p.id === selectedId) ?? VOICE_SHOWCASE_PRESETS[0]
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ backgroundImage: selected.fallbackGradient }}>
      {VOICE_SHOWCASE_PRESETS.map((preset, i) => (
        <img
          key={preset.id}
          src={preset.backdropImage}
          alt=""
          loading={i === 0 ? 'eager' : 'lazy'}
          className={`absolute inset-0 h-full w-full object-cover ${imageClassName} transition-opacity duration-500 ease-out motion-reduce:transition-none ${
            preset.id === selectedId ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      {playing && (
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-semibold text-primary shadow-sm backdrop-blur">
          <EqBars className="h-3" />
          Live
        </span>
      )}
      {children}
    </div>
  )
}

export function PicturaSoundShowcase({ demo = false }: { demo?: boolean } = {}) {
  const [selectedId, setSelectedId] = useState<VoiceShowcasePresetId>(VOICE_SHOWCASE_PRESETS[0].id)
  const [loadedId, setLoadedId] = useState<VoiceShowcasePresetId | null>(null)
  const [loadingId, setLoadingId] = useState<VoiceShowcasePresetId | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [peaks, setPeaks] = useState<Partial<Record<VoiceShowcasePresetId, number[]>>>({})
  const [error, setError] = useState<{ id: VoiceShowcasePresetId; message: string } | null>(null)
  const reducedMotion = usePrefersReducedMotion()

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioCacheRef = useRef<Map<VoiceShowcasePresetId, string>>(new Map())
  const requestRef = useRef(0)
  const rafRef = useRef<number | null>(null)

  const selected = VOICE_SHOWCASE_PRESETS.find((p) => p.id === selectedId) ?? VOICE_SHOWCASE_PRESETS[0]
  const selectedLoaded = loadedId === selected.id
  const progress = selectedLoaded && duration > 0 ? Math.min(1, currentTime / duration) : 0
  const status: PlaybackStatus =
    loadingId === selected.id
      ? 'loading'
      : selectedLoaded && isPlaying
        ? 'playing'
        : selectedLoaded && currentTime > 0
          ? 'paused'
          : 'idle'

  // Follow the playhead every frame while playing so the waveform and transcript move smoothly.
  useEffect(() => {
    if (!isPlaying || reducedMotion) return
    const tick = () => {
      if (audioRef.current) setCurrentTime(audioRef.current.currentTime)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [isPlaying, reducedMotion])

  useEffect(() => {
    const cache = audioCacheRef.current
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.removeAttribute('src')
      }
      cache.forEach((url) => URL.revokeObjectURL(url))
      cache.clear()
    }
  }, [])

  const getAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current
    const audio = new Audio()
    audio.preload = 'auto'
    audio.addEventListener('play', () => setIsPlaying(true))
    audio.addEventListener('pause', () => setIsPlaying(false))
    audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime))
    audio.addEventListener('loadedmetadata', () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
    })
    audio.addEventListener('ended', () => {
      setIsPlaying(false)
      audio.currentTime = 0
      setCurrentTime(0)
    })
    audioRef.current = audio
    return audio
  }, [])

  const decodePeaks = useCallback(async (id: VoiceShowcasePresetId, blob: Blob) => {
    const Ctx =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined
    if (!Ctx) return
    const context = new Ctx()
    try {
      const buffer = await context.decodeAudioData(await blob.arrayBuffer())
      const values = computePeaks(buffer.getChannelData(0), PEAK_BARS)
      setPeaks((prev) => ({ ...prev, [id]: values }))
    } catch {
      // Playback still works without a drawn waveform.
    } finally {
      void context.close?.()
    }
  }, [])

  const loadAndPlay = async (preset: VoiceShowcasePreset) => {
    const request = ++requestRef.current
    const audio = getAudio()
    audio.pause()
    setError(null)
    setSelectedId(preset.id)
    setLoadingId(preset.id)
    setCurrentTime(0)
    setDuration(0)

    try {
      let objectUrl = audioCacheRef.current.get(preset.id)
      if (!objectUrl) {
        const res = await fetch(`/api/voice/showcase-preview?preset=${encodeURIComponent(preset.id)}`, {
          method: 'GET',
        })
        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          if (request === requestRef.current) {
            setError({ id: preset.id, message: body?.error || 'Could not load this voice sample right now.' })
          }
          return
        }
        const blob = await res.blob()
        objectUrl = URL.createObjectURL(blob)
        audioCacheRef.current.set(preset.id, objectUrl)
        void decodePeaks(preset.id, blob)
      }
      if (request !== requestRef.current) return

      audio.src = objectUrl
      audio.currentTime = 0
      setLoadedId(preset.id)
      await audio.play()
    } catch {
      if (request === requestRef.current) {
        setError({ id: preset.id, message: 'Tap play again to start the sample.' })
      }
    } finally {
      if (request === requestRef.current) setLoadingId(null)
    }
  }

  const togglePreset = (preset: VoiceShowcasePreset) => {
    const audio = audioRef.current
    if (loadingId === preset.id) return
    if (audio && loadedId === preset.id && audio.src) {
      setSelectedId(preset.id)
      if (audio.paused) {
        setError(null)
        audio.play().catch(() => setError({ id: preset.id, message: 'Tap play again to start the sample.' }))
      } else {
        audio.pause()
      }
      return
    }
    void loadAndPlay(preset)
  }

  const seek = (seconds: number) => {
    const audio = audioRef.current
    if (!audio || !selectedLoaded) return
    audio.currentTime = seconds
    setCurrentTime(seconds)
  }

  const stageError = error?.id === selected.id ? error.message : null
  const playLabel = `${status === 'loading' ? 'Loading' : status === 'playing' ? 'Pause' : 'Play'} ${selected.title} voice sample`

  const playButton = (size: 'md' | 'lg') => (
    <button
      type="button"
      onClick={() => togglePreset(selected)}
      aria-label={playLabel}
      aria-busy={status === 'loading'}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_20px_-8px_var(--primary)] transition-transform duration-200 hover:scale-[1.04] active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card ${
        size === 'lg' ? 'h-14 w-14' : 'h-12 w-12'
      }`}
    >
      {status === 'loading' ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : status === 'playing' ? (
        <Pause className="h-5 w-5 fill-current" />
      ) : (
        <Play className="ml-0.5 h-5 w-5 fill-current" />
      )}
    </button>
  )

  const waveform = (
    <div className="space-y-1.5">
      <Waveform
        peaks={selectedLoaded ? peaks[selected.id] : undefined}
        progress={progress}
        status={status}
        currentTime={currentTime}
        duration={selectedLoaded ? duration : 0}
        label={`Seek in ${selected.voiceName}'s sample`}
        onSeek={seek}
      />
      <div className="flex justify-between text-[11px] font-medium tabular-nums text-muted-foreground">
        <span>{formatClock(selectedLoaded ? currentTime : 0)}</span>
        <span>{selectedLoaded && duration > 0 ? formatClock(duration) : '--:--'}</span>
      </div>
    </div>
  )

  const errorNote = stageError && (
    <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {stageError}
    </p>
  )

  const voiceButtonLabel = (preset: VoiceShowcasePreset) => {
    const playingThis = loadedId === preset.id && isPlaying
    return `${playingThis ? 'Pause' : 'Play'} ${preset.voiceName}, ${preset.title}`
  }

  if (demo) {
    return (
      <section
        aria-label="Nigerian voice demo"
        className="relative mx-auto flex min-h-svh w-full max-w-[432px] flex-col bg-background px-5 pb-5 pt-5 text-foreground sm:my-8 sm:min-h-[768px] sm:rounded-[32px] sm:shadow-xl"
      >
        <header className="mb-4">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="/favicon.svg" alt="" className="h-8 w-8" />
              <span className="text-xl font-semibold tracking-tight">Pictura</span>
            </div>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">Voice showcase</span>
          </div>
          <h1 className="text-[30px] font-semibold leading-[1.04] tracking-tight">
            Nigerian voices.
            <br />
            Made for your story.
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">Tap a voice to hear it.</p>
        </header>

        <article className="overflow-hidden rounded-[26px] border border-border bg-card shadow-[0_18px_40px_-24px_rgba(60,35,20,0.45)]">
          <StageArt selectedId={selected.id} playing={status === 'playing'} className="aspect-[16/10]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-card via-card/80 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-5 pb-3">
              <div className="min-w-0 space-y-1">
                <StatusPill status={status} voiceName={selected.voiceName} />
                <h2 className="text-[28px] font-semibold leading-none tracking-tight">{selected.voiceName}</h2>
                <p className="text-sm text-muted-foreground">{selected.title} voice</p>
              </div>
              {playButton('lg')}
            </div>
          </StageArt>
          <div className="space-y-3.5 px-5 pb-5 pt-3">
            <VoiceChips preset={selected} />
            {waveform}
            <Transcript script={selected.script} progress={progress} started={selectedLoaded && currentTime > 0} />
            {errorNote}
          </div>
        </article>

        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">Choose a voice</p>
          <ul className="grid grid-cols-4 gap-2.5">
            {VOICE_SHOWCASE_PRESETS.map((preset) => {
              const isSelected = preset.id === selected.id
              const playingThis = loadedId === preset.id && isPlaying
              return (
                <li key={preset.id}>
                  <button
                    type="button"
                    onClick={() => togglePreset(preset)}
                    aria-pressed={isSelected}
                    aria-label={voiceButtonLabel(preset)}
                    className="group flex w-full flex-col items-center gap-1.5 rounded-[20px] focus-visible:outline-none"
                  >
                    <span
                      className={`relative block aspect-square w-full overflow-hidden rounded-[18px] ring-2 ring-offset-2 ring-offset-background transition-shadow duration-200 motion-reduce:transition-none group-focus-visible:ring-primary ${
                        isSelected ? 'ring-primary' : 'ring-transparent'
                      }`}
                      style={{ backgroundImage: preset.fallbackGradient }}
                    >
                      <img src={preset.backdropImage} alt="" className="absolute inset-0 h-full w-full scale-[1.55] object-cover object-[70%_30%] [transform-origin:70%_28%]" />
                      {loadingId === preset.id ? (
                        <span className="absolute inset-0 flex items-center justify-center bg-card/50">
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        </span>
                      ) : playingThis ? (
                        <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <EqBars className="h-2.5" />
                        </span>
                      ) : null}
                    </span>
                    <span className={`text-[13px] font-semibold ${isSelected ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {preset.voiceName}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <footer className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-muted-foreground">
          <span>Created with Pictura Voice</span>
          <span className="font-semibold text-primary">picturaai.sbs</span>
        </footer>
      </section>
    )
  }

  return (
    <section id="picturasound" className="border-t border-border/60 bg-background py-14 sm:py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl space-y-1.5">
            <p className="text-sm font-medium tracking-tight text-primary sm:text-base">
              Meet Pictura Voice · Nigerian voices
            </p>
            <h2
              className="text-balance font-semibold leading-[1.12] tracking-tight text-foreground"
              style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)' }}
            >
              Voice AI that doesn&apos;t sound like an AI voice
            </h2>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              href="/api-docs"
              prefetch={false}
              className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-secondary sm:text-sm"
            >
              Voice API Docs
            </Link>
            <Link
              href="/voice"
              prefetch={false}
              className="group inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:text-sm"
            >
              <span>Open Voice Studio</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
          {/* Featured player for the selected voice */}
          <article
            aria-label={`${selected.voiceName}, ${selected.title} voice`}
            className="overflow-hidden rounded-[28px] border border-border bg-card shadow-[0_1px_2px_rgba(30,23,18,0.04),0_18px_40px_-28px_rgba(60,35,20,0.4)]"
          >
            <div className="grid h-full sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
              <StageArt
                selectedId={selected.id}
                playing={status === 'playing'}
                className="aspect-[16/10] sm:aspect-auto sm:min-h-full"
                imageClassName="object-[66%_0%] scale-[1.16] [transform-origin:62%_0%] sm:scale-[1.3]"
              />
              <div className="flex min-w-0 flex-col gap-4 p-5 sm:p-6 lg:p-7">
                <StatusPill status={status} voiceName={selected.voiceName} />
                <div>
                  <h3 className="text-[28px] font-semibold leading-none tracking-tight text-foreground sm:text-[32px]">
                    {selected.voiceName}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{selected.title} voice</p>
                </div>
                <VoiceChips preset={selected} />
                {waveform}
                <Transcript script={selected.script} progress={progress} started={selectedLoaded && currentTime > 0} />
                {errorNote}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3">
                    {playButton('md')}
                    <span aria-hidden="true" className="text-sm font-semibold text-foreground">
                      {status === 'playing' ? 'Pause' : status === 'loading' ? 'Generating…' : status === 'paused' ? 'Resume' : 'Play sample'}
                    </span>
                  </div>
                  <Link
                    href="/voice"
                    prefetch={false}
                    className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-primary hover:underline"
                  >
                    Try your own script
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </article>

          {/* Voice selector: swipe rail on phones, 2x2 on tablets, list beside the player on desktop */}
          <div className="min-w-0">
            <div className="mb-3 flex items-baseline justify-between">
              <p className="text-sm font-semibold text-foreground">Choose a voice</p>
              <p className="text-xs text-muted-foreground md:hidden">Swipe for more</p>
            </div>
            <ul
              aria-label="Nigerian voices"
              className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-1 [&::-webkit-scrollbar]:hidden"
            >
              {VOICE_SHOWCASE_PRESETS.map((preset) => {
                const isSelected = preset.id === selected.id
                const playingThis = loadedId === preset.id && isPlaying
                const loadingThis = loadingId === preset.id
                return (
                  <li key={preset.id} className="w-[86%] max-w-[18rem] shrink-0 snap-start min-[400px]:w-[78%] md:w-auto md:max-w-none">
                    <button
                      type="button"
                      onClick={() => togglePreset(preset)}
                      aria-pressed={isSelected}
                      aria-label={voiceButtonLabel(preset)}
                      className={`group flex w-full items-center gap-3 rounded-[20px] border p-2.5 pr-3 text-left min-[400px]:gap-3.5 min-[400px]:pr-3.5 transition-[border-color,background-color,box-shadow] duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                        isSelected
                          ? 'border-primary/55 bg-card shadow-[0_10px_24px_-18px_rgba(60,35,20,0.55)]'
                          : 'border-border bg-card/55 hover:border-primary/30 hover:bg-card'
                      }`}
                    >
                      <span
                        className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-[14px] min-[400px]:h-16 min-[400px]:w-16"
                        style={{ backgroundImage: preset.fallbackGradient }}
                      >
                        <img
                          src={preset.backdropImage}
                          alt=""
                          loading="lazy"
                          className="absolute inset-0 h-full w-full scale-[1.55] object-cover object-[70%_30%] [transform-origin:70%_28%]"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold leading-tight text-foreground">{preset.voiceName}</span>
                        <span className="mt-0.5 block whitespace-nowrap text-[12px] text-muted-foreground min-[400px]:text-[13px]">{preset.title}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-200 motion-reduce:transition-none ${
                          isSelected ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground group-hover:bg-primary/15'
                        }`}
                      >
                        {loadingThis ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : playingThis ? (
                          <EqBars className="h-3" />
                        ) : (
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Each sample is generated by Pictura Voice from the script shown.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
