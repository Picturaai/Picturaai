'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { MotionConfig, motion, type Variants } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Pause,
  Play,
} from './voice-studio-icons'
import { VOICE_SHOWCASE_PRESETS, type VoiceShowcasePreset, type VoiceShowcasePresetId } from '@/lib/voice-showcase-presets'
import {
  FEATURE_CYCLE_MS,
  buildTranscriptTiming,
  computePeaks,
  formatClock,
  getActiveWordIndex,
  liveBarHeight,
  nextFeaturedIndex,
  placeholderPeaks,
  restBarHeight,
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

const BARS = 48
const EASE = [0.22, 0.8, 0.24, 1] as const

type AnalyserGraph = { ctx: AudioContext; analyser: AnalyserNode; data: Uint8Array<ArrayBuffer> }

/** Shared playback: fetch once per preset, one sample at a time, live analyser for the meter. */
function useShowcasePlayer(reducedMotion: boolean) {
  const [activeId, setActiveId] = useState<VoiceShowcasePresetId | null>(null)
  const [loadingId, setLoadingId] = useState<VoiceShowcasePresetId | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState<number | null>(null)
  const [error, setError] = useState<{ id: VoiceShowcasePresetId; message: string } | null>(null)
  const [peaks, setPeaks] = useState<Partial<Record<VoiceShowcasePresetId, number[]>>>({})

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const cacheRef = useRef<Map<VoiceShowcasePresetId, string>>(new Map())
  const graphRef = useRef<AnalyserGraph | null>(null)

  useEffect(() => {
    const cache = cacheRef.current
    return () => {
      audioRef.current?.pause()
      if (audioRef.current) audioRef.current.src = ''
      cache.forEach((url) => URL.revokeObjectURL(url))
      cache.clear()
      graphRef.current?.ctx.close().catch(() => {})
    }
  }, [])

  const getAudio = () => {
    if (audioRef.current) return audioRef.current
    const audio = new Audio()
    audio.preload = 'auto'
    audio.addEventListener('play', () => setIsPlaying(true))
    audio.addEventListener('pause', () => setIsPlaying(false))
    audio.addEventListener('loadedmetadata', () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : null)
    })
    audio.addEventListener('timeupdate', () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setProgress(Math.min(1, audio.currentTime / audio.duration))
      }
    })
    audio.addEventListener('ended', () => {
      setIsPlaying(false)
      setProgress(0)
    })
    audioRef.current = audio
    return audio
  }

  /** Route the element through an analyser so the playing card's bars follow the voice. */
  const ensureGraph = (audio: HTMLAudioElement) => {
    if (graphRef.current || reducedMotion || typeof window === 'undefined') return graphRef.current
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    try {
      const ctx = new Ctx()
      const source = ctx.createMediaElementSource(audio)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.72
      source.connect(analyser)
      analyser.connect(ctx.destination)
      graphRef.current = { ctx, analyser, data: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)) }
    } catch {
      graphRef.current = null
    }
    return graphRef.current
  }

  const decodePeaks = async (id: VoiceShowcasePresetId, blob: Blob) => {
    if (typeof window === 'undefined' || typeof blob.arrayBuffer !== 'function') return
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    try {
      const ctx = graphRef.current?.ctx ?? new Ctx()
      const decoded = await ctx.decodeAudioData(await blob.arrayBuffer())
      setPeaks((prev) => ({ ...prev, [id]: computePeaks(decoded.getChannelData(0), BARS) }))
      if (!graphRef.current) ctx.close().catch(() => {})
    } catch {
      /* keep the placeholder outline */
    }
  }

  const toggle = async (preset: VoiceShowcasePreset) => {
    setError(null)
    const audio = getAudio()

    if (activeId === preset.id && audio.src) {
      if (!audio.paused) {
        audio.pause()
        return
      }
      try {
        await graphRef.current?.ctx.resume()
        await audio.play()
      } catch {
        setError({ id: preset.id, message: 'Tap play again to start the sample.' })
      }
      return
    }

    audio.pause()
    setProgress(0)
    setDuration(null)
    setActiveId(preset.id)
    setLoadingId(preset.id)
    // Create the analyser inside the tap so browsers allow the audio context to start.
    const graph = ensureGraph(audio)

    try {
      let url = cacheRef.current.get(preset.id)
      if (!url) {
        const res = await fetch(`/api/voice/showcase-preview?preset=${encodeURIComponent(preset.id)}`, { method: 'GET' })
        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          setError({ id: preset.id, message: body?.error || 'Could not load this voice sample right now.' })
          setActiveId(null)
          return
        }
        const blob = await res.blob()
        url = URL.createObjectURL(blob)
        cacheRef.current.set(preset.id, url)
        void decodePeaks(preset.id, blob)
      }
      audio.src = url
      audio.currentTime = 0
      await graph?.ctx.resume().catch(() => {})
      await audio.play()
    } catch {
      setError({ id: preset.id, message: 'Network error while loading this voice sample.' })
      setActiveId(null)
    } finally {
      setLoadingId(null)
    }
  }

  const pause = () => audioRef.current?.pause()

  return { activeId, loadingId, isPlaying, progress, duration, error, peaks, toggle, pause, audioRef, graphRef }
}

/** Waveform for the featured card: recorded peaks at rest, live analyser levels while playing. */
function VoiceWaveform({
  presetId,
  peaks,
  progress,
  live,
  audioRef,
  graphRef,
  reducedMotion,
}: {
  presetId: string
  peaks: number[]
  progress: number
  live: boolean
  audioRef: React.MutableRefObject<HTMLAudioElement | null>
  graphRef: React.MutableRefObject<AnalyserGraph | null>
  reducedMotion: boolean
}) {
  const barsRef = useRef<Array<HTMLSpanElement | null>>([])

  useEffect(() => {
    const bars = barsRef.current
    if (!live || reducedMotion) return
    let raf = 0
    let t = 0
    const tick = () => {
      t += 1
      const audio = audioRef.current
      const graph = graphRef.current
      const played = audio && audio.duration ? audio.currentTime / audio.duration : 0
      if (graph) graph.analyser.getByteFrequencyData(graph.data)
      for (let i = 0; i < bars.length; i++) {
        const bar = bars[i]
        if (!bar) continue
        const level = graph
          ? graph.data[2 + Math.floor((i / BARS) * 64)] / 255
          : 0.5 + 0.5 * Math.sin(t * 0.18 + i * 0.6)
        bar.style.transform = `scaleY(${liveBarHeight(peaks[i] ?? 0, level)})`
        bar.dataset.played = String((i + 0.5) / BARS <= played)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      bars.forEach((bar, i) => {
        if (bar) bar.style.transform = `scaleY(${restBarHeight(peaks[i] ?? 0)})`
      })
    }
  }, [live, reducedMotion, peaks, audioRef, graphRef])

  return (
    <div aria-hidden="true" data-voice-wave={presetId} className="flex h-9 items-center gap-[3px] sm:h-10">
      {peaks.map((peak, i) => (
        <span
          key={i}
          ref={(el) => {
            barsRef.current[i] = el
          }}
          data-played={String((i + 0.5) / BARS <= progress)}
          className="h-full min-w-0 flex-1 origin-center rounded-full bg-foreground/15 transition-[background-color] duration-200 data-[played=true]:bg-primary"
          style={{ transform: `scaleY(${restBarHeight(peak)})` }}
        />
      ))}
    </div>
  )
}

/** prefers-reduced-motion, read after mount so server and client render the same first frame. */
function usePrefersReducedMotion() {
  const [media, setMedia] = useState(false)
  useEffect(() => {
    const query = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined
    if (!query) return
    setMedia(query.matches)
    const onChange = () => setMedia(query.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])
  return media
}

function LiveBars() {
  return (
    <span aria-hidden="true" className="pictura-eq inline-flex h-3 items-end gap-[2px]">
      <span className="w-[3px] rounded-full bg-primary" />
      <span className="w-[3px] rounded-full bg-primary" />
      <span className="w-[3px] rounded-full bg-primary" />
    </span>
  )
}

export function PicturaSoundShowcase({ demo = false }: { demo?: boolean } = {}) {
  const prefersReduced = usePrefersReducedMotion()
  const player = useShowcasePlayer(prefersReduced)
  const { activeId, loadingId, isPlaying, progress, duration, error, peaks, toggle } = player

  const [featuredIdx, setFeaturedIdx] = useState(0)
  const [interacted, setInteracted] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [inView, setInView] = useState(false)
  const [copied, setCopied] = useState(false)
  const sectionRef = useRef<HTMLElement | null>(null)

  const featured = VOICE_SHOWCASE_PRESETS[featuredIdx]
  const featuredLoaded = activeId === featured.id
  const featuredPlaying = featuredLoaded && isPlaying
  const featuredLoading = loadingId === featured.id
  const cycling = !demo && !interacted && !prefersReduced
  const cycleRunning = cycling && inView && !hovering

  useEffect(() => {
    if (demo) return
    const node = sectionRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 })
    io.observe(node)
    return () => io.disconnect()
  }, [demo])

  const words = useMemo(() => buildTranscriptTiming(featured.script), [featured.script])
  const activeWord = featuredLoaded && progress > 0 ? getActiveWordIndex(words, progress) : -1
  const featuredPeaks = useMemo(
    () => peaks[featured.id] ?? placeholderPeaks(featured.referenceId, BARS),
    [peaks, featured.id, featured.referenceId]
  )

  const select = useCallback(
    (index: number) => {
      setInteracted(true)
      setFeaturedIdx(index)
      if (activeId && activeId !== VOICE_SHOWCASE_PRESETS[index].id) player.pause()
    },
    [activeId, player]
  )

  const play = (preset: VoiceShowcasePreset) => {
    setInteracted(true)
    setFeaturedIdx(VOICE_SHOWCASE_PRESETS.indexOf(preset))
    void toggle(preset)
  }

  const apiSnippet = (preset: VoiceShowcasePreset) =>
    JSON.stringify({ text: 'Your script here', referenceId: preset.referenceId, model: 's3-pro' }, null, 2)

  const copySnippet = async () => {
    const curl = `curl -X POST https://picturaai.sbs/api/voice/tts \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify({ text: 'Your script here', referenceId: featured.referenceId, model: 's3-pro' })}'`
    try {
      await navigator.clipboard.writeText(curl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error('Copy is blocked in this browser.')
    }
  }

  if (demo) {
    return (
      <section aria-label="Nigerian voice demo" className="relative mx-auto flex min-h-svh w-full max-w-[432px] flex-col bg-[#FAF7F2] px-5 py-6 text-[#1E1712] sm:my-8 sm:min-h-0 sm:aspect-[9/16] sm:rounded-[28px] sm:border sm:border-[#E7D5C7]">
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
              <article key={preset.id} className="@container relative flex h-[154px] flex-col justify-between overflow-hidden rounded-2xl border border-[#E7D5C7] p-3" style={{ backgroundColor: preset.fallbackColor }}>
                <img src={preset.backdropImage} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${preset.focal.x}% ${preset.focal.y}%` }} />
                <h2 className="relative self-start whitespace-nowrap rounded-full bg-[#FAF7F2] px-2.5 py-0.5 text-[clamp(0.75rem,10cqi,1rem)] font-semibold leading-tight tracking-tight">{preset.title}</h2>
                <div className="relative flex items-center justify-between gap-1 rounded-full border border-[#E7D5C7] bg-[#FAF7F2] py-1 pl-3 pr-1">
                  <span className="truncate text-xs font-medium">{preset.voiceName}</span>
                  <button
                    type="button"
                    onClick={() => void toggle(preset)}
                    disabled={Boolean(loadingId)}
                    aria-label={`${loading ? 'Loading' : playing ? 'Pause' : 'Play'} ${preset.title} voice sample`}
                    aria-pressed={playing}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#C87941] text-white transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80502F] disabled:opacity-60"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                  </button>
                </div>
              </article>
            )
          })}
        </div>

        <div className="flex flex-1 flex-col justify-center py-4" aria-live="polite">
          {error ? (
            <p role="alert" className="text-center text-sm text-[#80502F]">{error.message}</p>
          ) : activeId ? (
            <>
              <p className="mb-1 text-xs font-semibold text-[#80502F]">{loadingId ? 'Preparing' : isPlaying ? 'Now playing' : 'Selected'} · {VOICE_SHOWCASE_PRESETS.find((p) => p.id === activeId)?.voiceName}</p>
              <p className="text-sm leading-relaxed">&ldquo;{VOICE_SHOWCASE_PRESETS.find((p) => p.id === activeId)?.script}&rdquo;</p>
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

  const reveal: Variants = {
    hidden: { opacity: 0, y: prefersReduced ? 0 : 22 },
    show: (i: number = 0) => ({
      opacity: 1,
      y: 0,
      transition: { duration: prefersReduced ? 0 : 0.7, delay: prefersReduced ? 0 : 0.08 * i, ease: EASE },
    }),
  }

  const status = featuredLoading
    ? 'Preparing sample'
    : featuredPlaying
      ? 'Now playing'
      : featuredLoaded && progress > 0
        ? 'Paused'
        : 'Ready to play'

  const featuredError = error && error.id === featured.id ? error.message : null

  return (
    <MotionConfig reducedMotion="user">
    <section
      id="picturasound"
      ref={sectionRef}
      aria-labelledby="picturasound-title"
      className="border-t border-border/60 bg-background py-16 sm:py-20 md:py-24"
    >
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-80px' }}
        className="mx-auto max-w-6xl px-4 sm:px-6"
      >
        {/* Header: what these are, and the featured-voice indicator */}
        <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <motion.div variants={reveal} custom={0} className="max-w-[34rem]">
            <p className="text-sm font-medium text-primary">Pictura Voice · Nigerian English</p>
            <h2
              id="picturasound-title"
              className="mt-2 font-semibold leading-[1.08] tracking-[-0.02em] text-foreground text-balance"
              style={{ fontSize: 'clamp(1.875rem, 3.4vw, 2.75rem)' }}
            >
              Nigerian voices that don&apos;t sound like AI
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground sm:text-base">
              Four voices, each reading a real script. Press play to hear one, then use it in the studio or call it from the API.
            </p>
          </motion.div>

          <motion.div variants={reveal} custom={1} role="group" aria-label="Featured voice" className="grid w-full grid-cols-4 gap-3 lg:w-[400px]">
            {VOICE_SHOWCASE_PRESETS.map((preset, i) => {
              const on = i === featuredIdx
              const showsPlayback = on && activeId === preset.id && (isPlaying || progress > 0)
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => select(i)}
                  aria-label={`Feature ${preset.voiceName}, ${preset.title}`}
                  aria-current={on ? 'true' : undefined}
                  className="group/seg min-w-0 rounded-md pb-1 pt-1 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  <span className="flex items-baseline gap-1.5">
                    <span className={`font-mono text-[11px] transition-colors ${on ? 'text-primary' : 'text-muted-foreground'}`}>0{i + 1}</span>
                    <span className={`truncate text-[13px] transition-colors ${on ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground group-hover/seg:text-foreground'}`}>
                      {preset.voiceName}
                    </span>
                  </span>
                  <span className="mt-2 block h-[3px] overflow-hidden rounded-full bg-foreground/10">
                    {on && (
                      showsPlayback ? (
                        <span
                          className="block h-full origin-left rounded-full bg-primary transition-transform duration-300 ease-linear"
                          style={{ transform: `scaleX(${progress})` }}
                        />
                      ) : cycling ? (
                        <span
                          key={`cycle-${featuredIdx}`}
                          data-cycle-fill
                          className="pictura-cycle block h-full origin-left rounded-full bg-primary"
                          style={{ animationDuration: `${FEATURE_CYCLE_MS}ms`, animationPlayState: cycleRunning ? 'running' : 'paused' }}
                          onAnimationEnd={() => setFeaturedIdx((idx) => nextFeaturedIndex(idx, VOICE_SHOWCASE_PRESETS.length))}
                        />
                      ) : (
                        <span className="block h-full rounded-full bg-primary" />
                      )
                    )}
                  </span>
                </button>
              )
            })}
          </motion.div>
        </div>

        {/* Illustrated voice cards: the featured one opens into a player */}
        <ul
          aria-label="Nigerian voices"
          onPointerEnter={() => setHovering(true)}
          onPointerLeave={() => setHovering(false)}
          onFocus={() => setHovering(true)}
          onBlur={() => setHovering(false)}
          className="mt-8 flex flex-col gap-2.5 sm:mt-10 lg:h-[520px] lg:flex-row lg:gap-3"
        >
          {VOICE_SHOWCASE_PRESETS.map((preset, i) => {
            const on = i === featuredIdx
            const playing = activeId === preset.id && isPlaying
            const loading = loadingId === preset.id
            const playLabel = `${loading ? 'Loading' : playing ? 'Pause' : 'Play'} ${preset.voiceName}, ${preset.title}`
            return (
              <motion.li
                key={preset.id}
                variants={reveal}
                custom={2 + i}
                data-featured={on}
                className={`group relative isolate min-h-0 min-w-0 overflow-hidden rounded-[22px] border transition-[flex,height,border-color,transform] duration-700 ease-[cubic-bezier(0.22,0.8,0.24,1)] motion-reduce:transition-none has-[>button:active]:scale-[0.99] lg:h-auto ${
                  on
                    ? 'h-[440px] border-primary/55 sm:h-[520px] lg:flex-[3.3_1_0%]'
                    : 'h-[84px] border-border hover:border-primary/40 sm:h-[96px] lg:flex-[1_1_0%]'
                }`}
                style={{ backgroundColor: preset.fallbackColor }}
              >
                {/* The featured card lowers its illustration under a title band, so the title never sits on a face. */}
                <div
                  className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden transition-[top] duration-700 ease-[cubic-bezier(0.22,0.8,0.24,1)] motion-reduce:transition-none ${
                    on ? 'top-[78px] sm:top-[96px]' : 'top-0'
                  }`}
                >
                  <Image
                    src={preset.backdropImage}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 640px, 100vw"
                    className={`object-cover transition-[transform,object-position] duration-[1100ms] ease-[cubic-bezier(0.22,0.8,0.24,1)] motion-reduce:transition-none ${
                      on ? 'scale-100 lg:scale-[1.14]' : 'scale-[1.02] group-hover:scale-[1.07]'
                    }`}
                    style={{
                      objectPosition: on ? `90% ${preset.focal.y}%` : `${preset.focal.x}% ${preset.focal.y}%`,
                      transformOrigin: `${preset.focal.x}% 30%`,
                    }}
                  />
                </div>

                {!on && (
                  <button
                    type="button"
                    onClick={() => select(i)}
                    aria-label={`Show ${preset.voiceName}, ${preset.title}`}
                    className="absolute inset-0 z-0 cursor-pointer rounded-[22px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                  />
                )}

                {/* Collapsed: name plate with its own play button */}
                <div
                  inert={on}
                  className={`pointer-events-none absolute z-10 flex items-center transition-opacity duration-300 lg:inset-x-2.5 lg:bottom-2.5 left-3 top-1/2 -translate-y-1/2 lg:left-2.5 lg:top-auto lg:translate-y-0 ${
                    on ? 'opacity-0' : 'opacity-100 delay-200'
                  }`}
                >
                  <div className="pointer-events-auto flex min-w-0 items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-4 lg:w-full lg:gap-2 lg:pr-3">
                    <button
                      type="button"
                      onClick={() => play(preset)}
                      disabled={loading}
                      aria-label={playLabel}
                      aria-pressed={playing}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-transform lg:h-8 lg:w-8 duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-70"
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                    </button>
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-[14px] font-semibold text-foreground">{preset.voiceName}</span>
                      <span className="block truncate text-[12px] text-muted-foreground lg:text-[11.5px]">{preset.title}</span>
                    </span>
                  </div>
                </div>

                {/* Featured: title over the illustration and the player panel */}
                <div
                  inert={!on}
                  aria-hidden={!on}
                  className={`absolute inset-0 z-10 flex flex-col justify-between p-3 transition-opacity motion-reduce:transition-none sm:p-4 ${
                    on ? 'opacity-100 delay-300 duration-500' : 'pointer-events-none opacity-0 duration-150'
                  }`}
                >
                  <div className="px-2 pt-1.5 sm:px-3 sm:pt-2.5">
                    <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#80502F]">
                      <span>0{i + 1} / 0{VOICE_SHOWCASE_PRESETS.length}</span>
                      {playing && <LiveBars />}
                    </p>
                    <h3 className="mt-1.5 whitespace-nowrap text-[24px] font-semibold leading-none tracking-[-0.02em] text-foreground sm:text-[30px]">
                      {preset.title}
                    </h3>
                  </div>

                  <article
                    aria-label={`${preset.voiceName}, ${preset.title} voice`}
                    className="rounded-[18px] border border-border bg-card p-3.5 sm:p-4"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => play(preset)}
                        disabled={loading}
                        aria-label={`${loading ? 'Loading' : playing ? 'Pause' : 'Play'} ${preset.title} voice sample`}
                        aria-pressed={playing}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-200 hover:scale-[1.06] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-80"
                      >
                        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[17px] font-semibold leading-tight text-foreground">{preset.voiceName}</p>
                        <p className="line-clamp-2 text-[13px] leading-snug text-muted-foreground sm:truncate">{preset.traits.join(' · ')}</p>
                      </div>
                      <p className="shrink-0 font-mono text-[12px] tabular-nums text-muted-foreground">
                        {formatClock(on && featuredLoaded ? progress * (duration ?? 0) : 0)}
                        {on && featuredLoaded && duration ? <span className="text-muted-foreground/70"> / {formatClock(duration)}</span> : null}
                      </p>
                    </div>
                    <div className="mt-3">
                      {on && (
                        <VoiceWaveform
                          presetId={preset.id}
                          peaks={featuredPeaks}
                          progress={featuredLoaded ? progress : 0}
                          live={playing}
                          audioRef={player.audioRef}
                          graphRef={player.graphRef}
                          reducedMotion={prefersReduced}
                        />
                      )}
                    </div>
                  </article>
                </div>
              </motion.li>
            )
          })}
        </ul>

        {/* What it says, and how to use it */}
        <motion.div
          variants={reveal}
          custom={6}
          className="mt-3 grid overflow-hidden rounded-[22px] border border-border bg-card lg:grid-cols-[1.45fr_1fr]"
        >
          <div className="flex flex-col p-5 sm:p-7" aria-live="polite">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
              <span className="font-semibold text-foreground">Script</span>
              <span aria-hidden="true" className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">{featured.voiceName}, {featured.title.toLowerCase()}</span>
              <span aria-hidden="true" className="text-muted-foreground">·</span>
              {featuredError ? (
                <span role="alert" className="font-medium text-primary">{featuredError}</span>
              ) : (
                <span className={`inline-flex items-center gap-1.5 font-medium ${featuredPlaying ? 'text-primary' : 'text-muted-foreground'}`}>
                  {featuredPlaying && <LiveBars />}
                  {status}
                </span>
              )}
            </p>
            <blockquote
              key={featured.id}
              aria-label={featured.script}
              className="pictura-fade mt-3 text-[17px] leading-[1.55] tracking-[-0.01em] sm:text-[19px] lg:text-[22px]"
            >
              {words.map((word, wi) => (
                <span
                  key={wi}
                  aria-hidden="true"
                  className={`transition-colors duration-200 ${
                    activeWord < 0
                      ? 'text-foreground'
                      : wi === activeWord
                        ? 'text-primary'
                        : wi < activeWord
                          ? 'text-foreground'
                          : 'text-foreground/35'
                  }`}
                >
                  {word.text}{wi < words.length - 1 ? ' ' : ''}
                </span>
              ))}
            </blockquote>
            <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
              <ul aria-label="About this sample" className="flex flex-wrap gap-1.5">
                {['Nigerian English', featured.traits[0], 'Pictura Voice S3 Pro'].map((chip) => (
                  <li key={chip} className="rounded-full border border-border bg-background px-2.5 py-1 text-[12px] text-muted-foreground">
                    {chip}
                  </li>
                ))}
              </ul>
              <p className="text-[13px] text-muted-foreground">Generated from this exact script. No edits, no music bed.</p>
            </div>
          </div>

          <div className="border-t border-border p-5 sm:p-7 lg:border-l lg:border-t-0">
            <p className="text-[15px] font-semibold text-foreground">Use {featured.voiceName} in your work</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">Same voice, your words. Write a script in the studio, or send it from your app.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/voice"
                prefetch={false}
                className="group/cta inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 active:scale-[0.98]"
              >
                Try in studio
                <ArrowRight className="h-4 w-4 transition-transform group-hover/cta:translate-x-0.5" />
              </Link>
              <Link
                href="/api-docs"
                prefetch={false}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary active:scale-[0.98]"
              >
                API docs
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="relative mt-4 rounded-xl border border-border bg-secondary/60">
              <div className="flex items-center justify-between border-b border-border px-3 py-2">
                <span className="font-mono text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">POST</span> /api/voice/tts
                </span>
                <button
                  type="button"
                  onClick={copySnippet}
                  aria-label={copied ? 'Copied request' : `Copy API request for ${featured.voiceName}`}
                  className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12px] leading-[1.6] text-foreground">
                <code>
                  {apiSnippet(featured)
                    .split('\n')
                    .map((line, li) => {
                      const m = line.match(/^(\s*)"(\w+)": (.*)$/)
                      if (!m) return <span key={li} className="text-muted-foreground">{line}{'\n'}</span>
                      const value = m[2] === 'referenceId' ? `"${featured.referenceId.slice(0, 8)}…${featured.referenceId.slice(-4)}",` : m[3]
                      return (
                        <span key={li}>
                          {m[1]}<span className="text-muted-foreground">&quot;{m[2]}&quot;: </span>
                          <span className={m[2] === 'referenceId' ? 'text-primary' : ''}>{value}</span>{'\n'}
                        </span>
                      )
                    })}
                </code>
              </pre>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
    </MotionConfig>
  )
}
