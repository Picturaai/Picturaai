'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Disc3, Download, Heart, Mic2, Pause, Play, SkipBack, SkipForward, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react'
import {
  clampSeekTime,
  formatMediaTime,
  getActiveLyricIndex,
  playbackRatio,
  type SyncedLyricLine,
} from '@/lib/media'

const DEFAULT_WAVEFORM = [
  0.34, 0.56, 0.78, 0.44, 0.68, 0.92, 0.6, 0.36, 0.82, 0.5, 0.72, 0.42, 0.58, 0.85, 0.5, 0.32, 0.65, 0.9, 0.46, 0.56,
  0.75, 0.42, 0.6, 0.8, 0.46, 0.65, 0.88, 0.52, 0.38, 0.74, 0.48, 0.62, 0.86, 0.5, 0.34, 0.7, 0.44, 0.58, 0.82, 0.5,
]

const SKIP_SECONDS = 10

export interface InstrumentalInfo {
  bpm: number
  musicalKey: string
  stems: { name: string; role: string }[]
  note: string
}

/** Playable PicturaSound demo track: responsive flat layout, scrubbable waveform, live synced vocals or instrumental stems. */
export function AudioPreviewPlayer({
  src,
  title,
  subtitle,
  cover,
  modeLabel = 'Demo',
  credit,
  waveform = DEFAULT_WAVEFORM,
  syncedLyrics,
  instrumentalInfo,
  lyrics,
}: {
  src: string
  title: string
  subtitle: string
  cover: string
  modeLabel?: string
  credit?: string
  waveform?: number[]
  syncedLyrics?: SyncedLyricLine[]
  instrumentalInfo?: InstrumentalInfo
  lyrics?: React.ReactNode
}) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const mutedRef = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [likedTracks, setLikedTracks] = useState<Record<string, boolean>>({})
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [selectedStem, setSelectedStem] = useState<string | null>(null)

  const liked = Boolean(likedTracks[src])

  // Cleanly reset & reload audio element whenever switching tracks/tabs
  useEffect(() => {
    const audio = audioRef.current
    setPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setSelectedStem(null)
    if (!audio) return
    audio.pause()
    audio.muted = mutedRef.current
    audio.load()
    if (audio.readyState >= HTMLMediaElement.HAVE_METADATA && Number.isFinite(audio.duration)) {
      setDuration(audio.duration)
    }
  }, [src])

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      audio.play().catch(() => {
        /* playback can be refused before a user gesture; the button stays available */
      })
    } else {
      audio.pause()
    }
  }, [])

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current
    if (!audio) return
    const targetDuration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration
    const next = targetDuration > 0 ? clampSeekTime(seconds, targetDuration) : Math.max(0, seconds)
    audio.currentTime = next
    setCurrentTime(next)
  }, [duration])

  const jumpToLyric = useCallback(
    (seconds: number) => {
      const audio = audioRef.current
      if (!audio) return
      const targetDuration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration
      const next = targetDuration > 0 ? clampSeekTime(seconds, targetDuration) : Math.max(0, seconds)
      audio.currentTime = next
      setCurrentTime(next)
      if (audio.paused) {
        audio.play().catch(() => {})
      }
    },
    [duration]
  )

  const seekToRatio = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const bounds = event.currentTarget.getBoundingClientRect()
      if (bounds.width === 0) return
      const targetDuration = audioRef.current?.duration || duration
      seek(((event.clientX - bounds.left) / bounds.width) * targetDuration)
    },
    [duration, seek]
  )

  const toggleMuted = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    const nextMuted = !audio.muted
    audio.muted = nextMuted
    mutedRef.current = nextMuted
    setMuted(nextMuted)
  }, [])

  const toggleLiked = useCallback(() => {
    setLikedTracks((prev) => ({ ...prev, [src]: !prev[src] }))
  }, [src])

  const ratio = playbackRatio(currentTime, duration)
  const progressPercent = Math.round(ratio * 1000) / 10
  const activeLyricIdx = syncedLyrics ? getActiveLyricIndex(syncedLyrics, currentTime) : -1

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration)
          }
        }}
        onDurationChange={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration)
          }
        }}
      />

      {/* Top layout: compact cover + full-width info/controls */}
      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr]">
        {/* Cover art */}
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-secondary md:aspect-auto md:h-full md:border-b-0 md:border-r">
          <Image
            key={cover}
            src={cover}
            alt={`${title} cover art`}
            fill
            className="object-cover"
            sizes="(min-width: 768px) 240px, 100vw"
          />
          <div
            aria-hidden="true"
            className={`absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-foreground/85 text-background ${
              playing ? 'animate-spin' : ''
            }`}
            style={playing ? { animationDuration: '6s' } : undefined}
          >
            <Disc3 className="h-4 w-4" />
          </div>
        </div>

        {/* Track meta & responsive controls */}
        <div className="flex min-w-0 flex-col justify-between gap-5 p-4 sm:p-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="font-semibold text-primary">{modeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {formatMediaTime(duration)} · 44.1kHz · Stereo
              </span>
            </div>
            <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {title}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            {credit && (
              <p className="mt-1 text-[11px] text-muted-foreground/80">{credit}</p>
            )}
          </div>

          {/* Dedicated full-width seek row — never collides with buttons on narrow phones */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-10 flex-shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                {formatMediaTime(currentTime)}
              </span>
              <div className="relative flex flex-1 items-center py-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-primary transition-[width] duration-100"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  step={0.1}
                  value={currentTime}
                  onChange={(e) => seek(Number(e.target.value))}
                  aria-label="Seek track"
                  className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent outline-none [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-card [&::-moz-range-thumb]:bg-primary [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-card [&::-webkit-slider-thumb]:bg-primary"
                />
              </div>
              <span className="w-10 flex-shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
                {formatMediaTime(duration)}
              </span>
            </div>

            {/* Transport + utility controls row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => seek(currentTime - SKIP_SECONDS)}
                  aria-label={`Back ${SKIP_SECONDS} seconds`}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <SkipBack className="h-4 w-4 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={playing ? 'Pause track' : 'Play track'}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 active:scale-95"
                >
                  {playing ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 translate-x-0.5 fill-current" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => seek(currentTime + SKIP_SECONDS)}
                  aria-label={`Forward ${SKIP_SECONDS} seconds`}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <SkipForward className="h-4 w-4 fill-current" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMuted}
                  aria-label={muted ? 'Unmute track' : 'Mute track'}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleLiked}
                  aria-label={liked ? `Remove ${title} from favourites` : `Add ${title} to favourites`}
                  aria-pressed={liked}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background transition-colors hover:bg-secondary ${
                    liked ? 'border-primary/40 text-primary' : 'text-muted-foreground hover:text-primary'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
                </button>
                <a
                  href={src}
                  download
                  aria-label={`Download ${title}`}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <Download className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scrubbable waveform — flat solid bars */}
      <div className="border-t border-border bg-background px-4 py-4 sm:px-6 sm:py-5">
        <div
          onClick={seekToRatio}
          role="presentation"
          className="flex h-14 cursor-pointer items-center gap-[3px] sm:h-16 sm:gap-1"
        >
          {waveform.map((h, i) => {
            const played = i / (waveform.length - 1) <= ratio
            return (
              <span
                key={i}
                className={`flex-1 rounded-sm transition-colors duration-150 ${
                  played ? 'bg-primary' : 'bg-border'
                }`}
                style={{ height: `${Math.round(h * 100)}%` }}
              />
            )
          })}
        </div>
      </div>

      {/* Bottom panel: Synced singing lyrics OR Instrumental stems arrangement */}
      {syncedLyrics && syncedLyrics.length > 0 ? (
        <div className="border-t border-border bg-card px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mic2 className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
              <p className="text-xs font-semibold text-foreground">Synced Vocals</p>
            </div>
            <span className="text-[11px] text-muted-foreground">Tap any line to jump</span>
          </div>
          <div className="mt-3 grid gap-1 sm:grid-cols-2 sm:gap-x-3">
            {syncedLyrics.map((line, idx) => {
              const isActive = idx === activeLyricIdx
              return (
                <button
                  key={`${line.time}-${idx}`}
                  type="button"
                  onClick={() => jumpToLyric(line.time)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`flex w-full items-baseline gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-foreground'
                      : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                  }`}
                >
                  <span
                    className={`w-9 flex-shrink-0 font-mono text-[11px] tabular-nums ${
                      isActive ? 'font-semibold text-primary' : 'text-muted-foreground/80'
                    }`}
                  >
                    {formatMediaTime(line.time)}
                  </span>
                  <span className="min-w-0 flex-1 text-sm leading-snug">
                    {line.section && (
                      <span className="mr-1.5 font-mono text-[11px] text-muted-foreground">
                        [{line.section}]
                      </span>
                    )}
                    <span className={isActive ? 'font-medium text-foreground' : ''}>{line.text}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ) : instrumentalInfo ? (
        <div className="border-t border-border bg-card px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
              <p className="text-xs font-semibold text-foreground">Instrumental Arrangement</p>
            </div>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {instrumentalInfo.bpm} BPM · {instrumentalInfo.musicalKey} · No vocals
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{instrumentalInfo.note}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {instrumentalInfo.stems.map((stem) => {
              const focused = selectedStem === stem.name
              return (
                <button
                  key={stem.name}
                  type="button"
                  onClick={() => setSelectedStem((prev) => (prev === stem.name ? null : stem.name))}
                  aria-pressed={focused}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                    focused
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-background text-foreground hover:border-primary/40'
                  }`}
                >
                  <p className={`text-xs font-semibold ${focused ? 'text-primary' : 'text-foreground'}`}>
                    {stem.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{stem.role}</p>
                </button>
              )
            })}
          </div>
        </div>
      ) : lyrics ? (
        <div className="border-t border-border bg-card px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Mic2 className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
            <p className="text-xs font-semibold text-foreground">Lyrics</p>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-foreground">{lyrics}</p>
        </div>
      ) : null}
    </div>
  )
}
