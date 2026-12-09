'use client'

import React, { useEffect, useRef, useState } from 'react'
import { X, Share2, FolderPlus, Check, Download, ArrowDown, Play, Pause, Loader2 } from './voice-studio-icons'
import { toast } from 'sonner'
import type { StudioGenerationItem } from '@/lib/voice-studio-utils'
import { CURATED_VOICE_PERSONAS, formatDuration } from '@/lib/fish-audio'

interface VoiceAudioPlayerModalProps {
  open: boolean
  items: StudioGenerationItem[]
  activeId: string | null
  onSelectId: (id: string) => void
  onClose: () => void
  onToggleSaveAsset: (item: StudioGenerationItem) => void
}

const WAVE_HEIGHTS = [
  12, 22, 16, 30, 38, 24, 14, 18, 12, 10, 14, 24, 18, 28, 34, 26, 20, 14, 18, 26, 32,
  20, 14, 12, 16, 28, 36, 24, 18, 14, 22, 28, 20, 16, 12, 20, 26, 32, 22, 18, 14, 20,
]

function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  const token = localStorage.getItem('pictura_session')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export function VoiceAudioPlayerModal({
  open,
  items,
  activeId,
  onSelectId,
  onClose,
  onToggleSaveAsset,
}: VoiceAudioPlayerModalProps) {
  const activeItem = items.find((item) => item.id === activeId) || items[0] || null
  const [isPlaying, setIsPlaying] = useState(false)
  const [loadingAudio, setLoadingAudio] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [streamedUrl, setStreamedUrl] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const cacheRef = useRef<Map<string, string>>(new Map())

  useEffect(() => {
    if (!open) {
      audioRef.current?.pause()
      setIsPlaying(false)
      return
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    const cache = cacheRef.current
    return () => {
      cache.forEach((url) => URL.revokeObjectURL(url))
      cache.clear()
    }
  }, [])

  // For starter items without an audioUrl yet, synthesize real studio audio via Fish Audio API
  useEffect(() => {
    if (!open || !activeItem) return
    if (activeItem.audioUrl) {
      setStreamedUrl(null)
      setLoadingAudio(false)
      return
    }

    const cached = cacheRef.current.get(activeItem.id)
    if (cached) {
      setStreamedUrl(cached)
      setLoadingAudio(false)
      return
    }

    const controller = new AbortController()
    setLoadingAudio(true)
    const matchedPersona = CURATED_VOICE_PERSONAS.find((v) => v.id === activeItem.voiceId)

    fetch('/api/voice/tts', {
      method: 'POST',
      credentials: 'include',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        text: activeItem.text,
        referenceId: matchedPersona?.referenceId,
        model: 's3-pro',
        format: 'mp3',
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}))
          throw new Error(err?.error || 'Could not synthesize voice sample')
        }
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        cacheRef.current.set(activeItem.id, url)
        setStreamedUrl(url)
      })
      .catch((err) => {
        if ((err as Error)?.name !== 'AbortError') {
          toast.error((err as Error)?.message || 'Unable to load audio sample')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingAudio(false)
      })

    return () => controller.abort()
  }, [open, activeItem?.id, activeItem?.audioUrl, activeItem?.text, activeItem?.voiceId])

  const playableUrl = activeItem?.audioUrl || streamedUrl

  useEffect(() => {
    if (!open || !playableUrl || !audioRef.current) return
    audioRef.current.currentTime = 0
    setCurrentTime(0)
    audioRef.current
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false))
  }, [open, playableUrl])

  if (!open || !activeItem) return null

  const togglePlay = () => {
    const el = audioRef.current
    if (!el || loadingAudio) return
    if (isPlaying) {
      el.pause()
    } else {
      el.play().catch(() => {})
    }
  }

  const handleShare = async () => {
    const snippet = activeItem.text.slice(0, 120)
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Pictura Voice — ${activeItem.voiceName}`,
          text: snippet,
          url: window.location.href,
        })
        return
      } catch {
        // Fallback to clipboard
      }
    }
    navigator.clipboard?.writeText(`${activeItem.voiceName}: "${snippet}"`).catch(() => {})
    toast.success('Clip summary copied to clipboard')
  }

  const handleDownload = () => {
    if (!playableUrl) {
      toast.info('Audio is still loading from Pictura Voice')
      return
    }
    const a = document.createElement('a')
    a.href = playableUrl
    a.download = `pictura-${activeItem.id}.${activeItem.audioUrl ? activeItem.format : 'mp3'}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    toast.success('Downloading studio audio')
  }

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Audio playback studio"
      className="voice-player fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#12100E] text-[#FAF6F0]"
    >
      <div className="flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-6">
        <div className="min-w-0 pr-4">
          <p className="text-sm font-medium text-[#FAF6F0] truncate">{activeItem.voiceName}</p>
          <p className="text-xs text-[#A3988E] truncate">
            {activeItem.model} · {activeItem.createdAt}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleSaveAsset(activeItem)}
            aria-label={activeItem.savedToAssets ? 'Saved to assets' : 'Save to assets'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              activeItem.savedToAssets
                ? 'bg-primary text-primary-foreground'
                : 'bg-[#FAF6F0] text-[#1B1613] hover:bg-[#EFE8DF]'
            }`}
          >
            {activeItem.savedToAssets ? <Check className="h-4 w-4" /> : <FolderPlus className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share audio clip"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FAF6F0] text-[#1B1613] hover:bg-[#EFE8DF] transition-colors"
          >
            <Share2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close player"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FAF6F0] text-[#1B1613] hover:bg-[#EFE8DF] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <button
          type="button"
          onClick={togglePlay}
          disabled={loadingAudio}
          aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
          className="group flex w-full min-w-0 max-w-full flex-col items-center gap-6 focus:outline-none disabled:opacity-70"
        >
          <div className="voice-player-wave flex w-full max-w-[284px] items-center justify-center gap-[4px] sm:gap-[6px] h-20">
            {WAVE_HEIGHTS.map((h, idx) => {
              const barRatio = idx / WAVE_HEIGHTS.length
              const active = isPlaying && barRatio <= progressRatio
              return (
                <span
                  key={idx}
                  className={`w-[3px] min-w-0 flex-1 rounded-full transition-all duration-150 ${
                    active ? 'bg-primary' : 'bg-[#FAF6F0]/85'
                  }`}
                  style={{
                    height: `${isPlaying ? Math.max(8, h + ((idx % 3) - 1) * 4) : h * 0.72}px`,
                  }}
                />
              )
            })}
          </div>

          <div className="flex items-center gap-3 rounded-full border border-[#FAF6F0]/15 bg-[#FAF6F0]/8 px-4 py-2 text-xs text-[#FAF6F0]">
            {loadingAudio ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Synthesizing studio audio...</span>
              </>
            ) : (
              <>
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                <span className="font-mono tabular-nums">
                  {formatDuration(currentTime)} / {formatDuration(duration)}
                </span>
              </>
            )}
          </div>
        </button>

        <p className="mt-6 max-w-xl text-center text-sm text-[#A3988E] line-clamp-2 px-4">
          {activeItem.text}
        </p>
      </div>

      <div className="rounded-t-[28px] bg-card text-foreground border-t border-border px-4 pt-5 pb-6 sm:px-8">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {items.slice(0, 12).map((clip) => {
              const isSelected = clip.id === activeItem.id
              return (
                <button
                  key={clip.id}
                  type="button"
                  onClick={() => onSelectId(clip.id)}
                  aria-label={`Select ${clip.voiceName} clip`}
                  className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                    isSelected
                      ? 'border-2 border-foreground bg-secondary/70'
                      : 'border border-border bg-secondary/40 hover:bg-secondary/70'
                  }`}
                >
                  <div className="flex items-center gap-[3px]">
                    {[10, 16, 22, 14, 18, 10].map((barH, i) => (
                      <span
                        key={i}
                        className={`w-[2px] rounded-full ${
                          isSelected ? 'bg-primary' : 'bg-foreground/65'
                        }`}
                        style={{ height: `${barH}px` }}
                      />
                    ))}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownload}
              aria-label="Quick download audio"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-secondary/80 transition-colors"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="flex-1 h-12 rounded-full bg-foreground text-background text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
            >
              <Download className="h-4 w-4" />
              <span>Download</span>
            </button>
          </div>
        </div>
      </div>

      {playableUrl && (
        <audio
          ref={audioRef}
          src={playableUrl}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
          className="hidden"
        />
      )}
    </div>
  )
}
