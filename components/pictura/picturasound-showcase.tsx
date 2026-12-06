'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { formatMediaTime, playbackRatio } from '@/lib/media'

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
    prompt: 'Dreamy electro-pop anthem with expressive lead vocals, warm synth arpeggios, and crisp four-on-the-floor drums.',
    cover: '/images/cover-come-inside.jpg',
    src: '/audio/come-inside-vocal.mp3',
    durationLabel: '0:42',
  },
  {
    id: 'golden-hour',
    title: 'golden hour',
    vibe: 'Afrobeats',
    bpm: 108,
    prompt: 'Sunlit Afrobeats groove with talking drums, warm Rhodes electric piano, and rhythmic palm-wine guitar.',
    cover: '/images/album-lagos-sunset.jpg',
    src: '/audio/lagos-sunset.mp3',
    durationLabel: '0:19',
  },
  {
    id: 'midnight-log',
    title: 'midnight log',
    vibe: 'Amapiano',
    bpm: 113,
    prompt: 'Deep late-night Amapiano groove with resonant log drums, lush jazzy chords, and crisp shakers.',
    cover: '/images/album-eko-midnight.jpg',
    src: '/audio/eko-midnight.mp3',
    durationLabel: '0:18',
  },
  {
    id: 'homesick',
    title: 'homesick',
    vibe: 'Indie Vocal',
    bpm: 74,
    prompt: 'Intimate indie pop ballad with airy vocals, fingerpicked acoustic guitar, and warm analog swells.',
    cover: '/images/cover-homesick.jpg',
    src: '/audio/homesick-vocal.mp3',
    durationLabel: '0:45',
  },
  {
    id: 'palm-shade',
    title: 'palm shade',
    vibe: 'Highlife',
    bpm: 102,
    prompt: 'Warm West African Highlife with melodic nylon guitar riffs, syncopated clave, and smooth walking bass.',
    cover: '/images/album-palm-wine.jpg',
    src: '/audio/palm-wine-breeze.mp3',
    durationLabel: '0:20',
  },
  {
    id: 'velvet-echo',
    title: 'velvet echo',
    vibe: 'Afro-Soul',
    bpm: 98,
    prompt: 'Laid-back Alté Afro-Soul with electric piano ninths, swung rim clicks, and delicate kalimba accents.',
    cover: '/images/album-zaria-gold.jpg',
    src: '/audio/zaria-gold.mp3',
    durationLabel: '0:20',
  },
]

type AudioCodeTab = 'curl' | 'python' | 'typescript'

function buildAudioSnippet(tab: AudioCodeTab, track: SoundTrack): string {
  const safePrompt = track.prompt.replace(/"/g, '\\"')
  if (tab === 'curl') {
    return `curl -X POST https://picturaai.sbs/api/v1/audio/generate \\
  -H "Authorization: Bearer pic_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "picturasound-v1",
    "prompt": "${safePrompt}",
    "bpm": ${track.bpm}
  }'`
  }
  if (tab === 'python') {
    return `import requests

res = requests.post(
    "https://picturaai.sbs/api/v1/audio/generate",
    headers={"Authorization": "Bearer pic_live_..."},
    json={
        "model": "picturasound-v1",
        "prompt": "${safePrompt}",
        "bpm": ${track.bpm},
    },
)
print(res.json()["audio_url"])`
  }
  return `const res = await fetch("https://picturaai.sbs/api/v1/audio/generate", {
  method: "POST",
  headers: {
    Authorization: "Bearer pic_live_...",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "picturasound-v1",
    prompt: "${safePrompt}",
    bpm: ${track.bpm},
  }),
})`
}

/**
 * Multi-strand harmonic ribbon waveform inspired by the Stability.ai text-to-audio showcase,
 * rendered cleanly in Pictura's warm terracotta & espresso flat vector palette (zero glow, zero shadows).
 */
function HarmonicWaveRibbon({
  playing,
  progress,
  onSeekRatio,
}: {
  playing: boolean
  progress: number
  onSeekRatio: (ratio: number) => void
}) {
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    if (!playing) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setPhase((p) => (p + dt * 3.4) % (Math.PI * 200))
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  const width = 440
  const height = 76
  const midY = height / 2
  const strands = 7

  const buildPath = (strandIndex: number) => {
    const spread = (strandIndex - (strands - 1) / 2) / ((strands - 1) / 2)
    const points: string[] = []
    const steps = 64
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const x = u * width
      const envelope = Math.sin(u * Math.PI)
      const amp = (playing ? 22 : 16) * (0.45 + 0.55 * envelope)
      const freq = 2.6 + strandIndex * 0.14
      const y =
        midY +
        Math.sin(u * Math.PI * 2 * freq + phase + spread * 0.65) * amp * (0.72 + Math.abs(spread) * 0.28) +
        Math.cos(u * Math.PI * 3.2 - phase * 0.65 + spread) * (playing ? 4.5 : 2.5) * envelope
      points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    }
    return points.join(' ')
  }

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    onSeekRatio(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)))
  }

  const playedX = Math.max(0, Math.min(width, progress * width))

  return (
    <div
      onClick={handleClick}
      role="slider"
      tabIndex={0}
      aria-label="Audio waveform seek"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onSeekRatio(Math.min(1, progress + 0.1))
        if (e.key === 'ArrowLeft') onSeekRatio(Math.max(0, progress - 0.1))
      }}
      className="relative flex-1 cursor-pointer select-none py-1 outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-lg"
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="h-16 w-full sm:h-[74px]"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="pictura-wave-played">
            <rect x="0" y="0" width={playedX} height={height} />
          </clipPath>
        </defs>

        {/* Unplayed subtle warm strands */}
        <g fill="none">
          {Array.from({ length: strands }).map((_, s) => (
            <path
              key={`base-${s}`}
              d={buildPath(s)}
              stroke="#C9B7A6"
              strokeWidth={s === 3 ? 1.5 : 1}
              strokeOpacity={s === 3 ? 0.9 : 0.45}
            />
          ))}
        </g>

        {/* Active terracotta strands synced to playback position */}
        <g fill="none" clipPath="url(#pictura-wave-played)">
          {Array.from({ length: strands }).map((_, s) => (
            <path
              key={`played-${s}`}
              d={buildPath(s)}
              stroke="#C87941"
              strokeWidth={s === 3 ? 1.8 : 1.15}
              strokeOpacity={s === 3 ? 1 : 0.72}
            />
          ))}
        </g>
      </svg>
    </div>
  )
}

/**
 * Compact, high-craft PicturaSound showcase modeled on the Stability.ai text-to-audio layout,
 * strictly adhering to Pictura's warm cream + espresso + terracotta flat design system.
 */
export function PicturaSoundShowcase() {
  const [tracks, setTracks] = useState<SoundTrack[]>(SOUND_TRACKS)
  const [selectedId, setSelectedId] = useState<string>(SOUND_TRACKS[0].id)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [codeTab, setCodeTab] = useState<AudioCodeTab>('curl')
  const [copied, setCopied] = useState(false)

  const audioRef = useRef<HTMLAudioElement>(null)
  const shouldAutoPlayRef = useRef(false)
  const mutedRef = useRef(false)

  useEffect(() => {
    let active = true
    fetch('/api/showcase-tracks', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.tracks) || data.tracks.length === 0) return
        setTracks(data.tracks)
        setSelectedId((prev) =>
          data.tracks.some((t: SoundTrack) => t.id === prev) ? prev : data.tracks[0].id
        )
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const activeTrack = tracks.find((t) => t.id === selectedId) || tracks[0]

  useEffect(() => {
    const audio = audioRef.current
    setCurrentTime(0)
    setDuration(0)
    if (!audio) return
    audio.pause()
    audio.muted = mutedRef.current
    audio.load()

    if (shouldAutoPlayRef.current) {
      shouldAutoPlayRef.current = false
      audio.play().catch(() => setPlaying(false))
    } else {
      setPlaying(false)
    }
  }, [activeTrack.src])

  const handleSelectTrack = (id: string) => {
    if (id === selectedId) {
      togglePlay()
      return
    }
    shouldAutoPlayRef.current = playing
    setSelectedId(id)
  }

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      audio.play().catch(() => {})
    } else {
      audio.pause()
    }
  }, [])

  const toggleMute = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    const next = !audio.muted
    audio.muted = next
    mutedRef.current = next
    setMuted(next)
  }, [])

  const handleSeekRatio = useCallback(
    (ratio: number) => {
      const audio = audioRef.current
      if (!audio) return
      const targetDuration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration
      if (targetDuration <= 0) return
      const nextTime = ratio * targetDuration
      audio.currentTime = nextTime
      setCurrentTime(nextTime)
    },
    [duration]
  )

  const codeSnippet = buildAudioSnippet(codeTab, activeTrack)

  const handleCopyCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(codeSnippet).catch(() => {})
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  const ratio = playbackRatio(currentTime, duration)

  return (
    <section id="picturasound" className="border-t border-border/60 bg-background py-16 md:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {/* Compact Editorial Header with Beta status */}
        <div className="mx-auto max-w-xl text-center">
          <div className="inline-flex items-center justify-center gap-2">
            <p className="font-mono text-xs font-medium tracking-[0.14em] uppercase text-primary">
              PicturaSound · Text-to-Audio
            </p>
            <span className="rounded-md bg-foreground px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-background">
              Beta
            </span>
          </div>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl text-balance">
            Studio-grade music, now in Beta
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Generate full-arrangement vocals, Afrobeats, Amapiano, Highlife, and instrumentals from a single prompt — select an album cover and hit play.
          </p>
        </div>

        {/* Hidden HTML5 audio element powering real stereo playback */}
        <audio
          ref={audioRef}
          src={activeTrack.src}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration)
          }}
        />

        {/* Module 1: "hear the model" card matching Stability.ai layout in Pictura warm cream/espresso */}
        <div className="relative mt-10 overflow-hidden rounded-3xl border border-border bg-card p-5 sm:p-7">
          {/* Subtle top-right circular stamp seal matching reference */}
          <svg
            aria-hidden="true"
            viewBox="0 0 110 110"
            className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 text-border sm:h-28 sm:w-28"
          >
            <defs>
              <path
                id="pictura-hear-ring"
                d="M 55, 55 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
              />
            </defs>
            <circle cx="55" cy="55" r="24" fill="none" stroke="currentColor" strokeWidth="1" />
            <text
              fill="#8D7C6E"
              fontSize="8.5"
              fontWeight="600"
              letterSpacing="2.4"
              className="font-mono uppercase"
            >
              <textPath href="#pictura-hear-ring">
                HEAR THE MODEL · PICTURASOUND ·
              </textPath>
            </text>
          </svg>

          {/* Module Top Meta Row (static dots — NO blinking) */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                <span className="h-2.5 w-2.5 rounded-full bg-border" />
                <span className="h-2.5 w-2.5 rounded-full bg-border" />
              </div>
              <span className="text-xs font-medium text-muted-foreground">hear the model</span>
            </div>
            <span className="pr-20 font-mono text-xs text-muted-foreground sm:pr-24">text-to-audio · beta</span>
          </div>

          <p className="mt-5 text-sm font-medium text-foreground sm:text-base">
            Select an album &amp; hit play to hear a sample
          </p>

          {/* Square Album Selector Grid */}
          <div
            role="radiogroup"
            aria-label="Select a sample track"
            className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3"
          >
            {tracks.map((track) => {
              const isSelected = track.id === activeTrack.id
              return (
                <button
                  key={track.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectTrack(track.id)}
                  className="group text-left outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
                >
                  <div
                    className={`relative aspect-square w-full overflow-hidden rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary ring-offset-2 ring-offset-card'
                        : 'border-border opacity-85 group-hover:opacity-100 group-hover:border-primary/50'
                    }`}
                  >
                    <img
                      src={track.cover}
                      alt={`${track.title} — ${track.vibe} cover`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p
                    className={`mt-1.5 truncate text-[11px] font-medium ${
                      isSelected ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                    }`}
                  >
                    {track.vibe}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Active Track Title & Quoted Prompt */}
          <div className="mt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {activeTrack.title}
              </h3>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {activeTrack.vibe} · {activeTrack.bpm} BPM
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              &ldquo;{activeTrack.prompt}&rdquo;
            </p>
          </div>

          {/* Play Button + Harmonic Flowing Ribbon Wave (exact Stability.ai composition) */}
          <div className="mt-5 flex items-center gap-4 sm:gap-5">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
              className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full border-2 transition-colors sm:h-16 sm:w-16 ${
                playing
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-primary/45 bg-background text-foreground hover:border-primary'
              }`}
            >
              {playing ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 translate-x-0.5 fill-current" />
              )}
            </button>

            <HarmonicWaveRibbon
              playing={playing}
              progress={ratio}
              onSeekRatio={handleSeekRatio}
            />
          </div>

          {/* Quiet Footer Hairline */}
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-3.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span className="text-foreground font-medium">picturasound-v1</span>
              <span className="rounded bg-primary/12 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-primary">
                Beta
              </span>
              <span aria-hidden="true">·</span>
              <span>44.1kHz</span>
              <span aria-hidden="true">·</span>
              <span>
                {formatMediaTime(currentTime)} / {duration > 0 ? formatMediaTime(duration) : activeTrack.durationLabel}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <a
                href={activeTrack.src}
                download
                aria-label={`Download ${activeTrack.title}`}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                <Download className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Dashed Vertical Connector Stem matching Stability.ai reference */}
        <div className="ml-8 h-6 border-l border-dashed border-border sm:ml-10" aria-hidden="true" />

        {/* Module 2: Compact "use the model" API Card */}
        <div className="rounded-3xl border border-border bg-[#191512] p-5 text-[#F4EDE4] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
              </div>
              <span className="text-xs font-medium text-[#C5B6A8]">use the model</span>
            </div>
            <span className="font-mono text-xs text-[#9C8D7F]">text-to-audio</span>
          </div>

          <p className="mt-3 font-mono text-xs text-[#EFE5D8] sm:text-sm">
            POST /api/v1/audio/generate
          </p>

          <div className="mt-3.5 flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-1">
              {(['curl', 'python', 'typescript'] as AudioCodeTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCodeTab(tab)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    codeTab === tab
                      ? 'bg-primary text-primary-foreground'
                      : 'text-[#B5A799] hover:text-white'
                  }`}
                >
                  {tab === 'curl' ? 'cURL' : tab === 'python' ? 'Python' : 'TypeScript'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="Copy audio API snippet"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#D8CBBF] transition-colors hover:border-primary hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          <pre className="mt-3 overflow-x-auto font-mono text-[11px] leading-relaxed text-[#E7DDD2]">
            <code>{codeSnippet}</code>
          </pre>
        </div>
      </div>
    </section>
  )
}
