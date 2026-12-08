'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Maximize2, Minimize2, Pause, Play, Volume2, VolumeX } from './voice-studio-icons'
import { clampSeekTime, formatMediaTime, playbackRatio } from '@/lib/media'

/**
 * Clean, cinema-grade autoplaying preview of a PicturaGen HD reel.
 * Plays muted once scrolled into view, pauses when off-screen, and gives
 * visitors immediate scrub, mute, play/pause, and fullscreen controls with
 * unobstructed visual framing.
 */
export function VideoPreviewPlayer({
  src,
  poster,
  label,
  durationLabel,
  resolutionLabel = '1280×720 HD',
}: {
  src: string
  poster: string
  seed?: string
  label?: string
  durationLabel?: string
  resolutionLabel?: string | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const userPausedRef = useRef(false)

  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)

  const play = useCallback(() => {
    videoRef.current?.play().catch(() => {
      /* browser autoplay policy may pause until interaction */
    })
  }, [])

  const toggle = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      userPausedRef.current = false
      play()
    } else {
      userPausedRef.current = true
      video.pause()
    }
  }, [play])

  const toggleMuted = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
  }, [])

  const seek = useCallback((seconds: number) => {
    const video = videoRef.current
    if (!video) return
    video.currentTime = clampSeekTime(seconds, video.duration)
    setCurrentTime(video.currentTime)
  }, [])

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    } else {
      container.requestFullscreen?.().catch(() => {})
    }
  }, [])

  // Autoplay while in view, pause when scrolled away
  useEffect(() => {
    const container = containerRef.current
    const video = videoRef.current
    if (!container || !video) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!reducedMotion && !userPausedRef.current) play()
        } else if (!video.paused) {
          video.pause()
        }
      },
      { threshold: 0.35 }
    )

    observer.observe(container)
    return () => observer.disconnect()
  }, [play])

  // Reload and autoplay smoothly whenever the visitor switches reels
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    userPausedRef.current = false
    setCurrentTime(0)
    setDuration(0)
    video.load()
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reducedMotion) {
      video.play().catch(() => {})
    }
  }, [src])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      setDuration(video.duration)
      setPlaying(!video.paused)
    }
  }, [])

  useEffect(() => {
    const onFullscreenChange = () =>
      setFullscreen(document.fullscreenElement === containerRef.current)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  const ratio = playbackRatio(currentTime, duration)

  return (
    <div
      ref={containerRef}
      className="group/player relative aspect-video w-full overflow-hidden bg-[#12100E]"
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        aria-label={label ? `${label} video preview` : 'PicturaGen video preview'}
        className="h-full w-full cursor-pointer object-cover"
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
      />

      {/* Metadata on flat dark pills, legible on any frame (flat by contract). */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white/95">
          {label && <span>{label}</span>}
          {label && durationLabel && (
            <span className="text-white/50" aria-hidden="true">
              ·
            </span>
          )}
          {durationLabel && <span className="text-white/75 font-mono text-[11px]">{durationLabel}</span>}
        </div>
        {resolutionLabel && <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-mono tracking-wide text-white/90">
          {resolutionLabel}
        </span>}
      </div>

      {/* Center Play trigger — only visible when paused */}
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause preview' : 'Play preview'}
        className={`absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#1A1614] transition-all duration-200 hover:scale-105 ${
          playing ? 'pointer-events-none scale-90 opacity-0' : 'scale-100 opacity-100'
        }`}
      >
        <Play className="h-6 w-6 translate-x-0.5 fill-current" />
      </button>

      {/* Bottom measured cinema scrim & sleek transport controls */}
      <div className="absolute inset-x-0 bottom-0 bg-black/65 px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Pause' : 'Play'}
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            {playing ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-px fill-current" />
            )}
          </button>

          <div className="relative flex h-4 flex-1 items-center">
            <span className="pointer-events-none absolute inset-x-0 h-1.5 rounded-full bg-white/25" aria-hidden="true" />
            <span className="pointer-events-none absolute left-0 h-1.5 rounded-full bg-[#C87941]" style={{ width: `${ratio * 100}%` }} aria-hidden="true" />
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.05}
              value={currentTime}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek video"
              className="relative h-1.5 w-full cursor-pointer appearance-none rounded-full bg-transparent outline-none [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
            />
          </div>

          <span className="flex-shrink-0 font-mono text-[11px] tabular-nums text-white/85">
            {formatMediaTime(currentTime)} / {formatMediaTime(duration)}
          </span>

          <button
            type="button"
            onClick={toggleMuted}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="hidden h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white sm:flex"
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  )
}
