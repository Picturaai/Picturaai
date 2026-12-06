'use client'

import React, { useState, useRef, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Heart,
  CircleDollarSign,
  Clock,
  Image as ImageIcon,
  MoveHorizontal,
} from 'lucide-react'
import { PicturaIcon } from './pictura-logo'
import { GitHubIcon } from './github-star-button'
import { GITHUB_REPO_URL } from '@/lib/github'
import { resolveSwipeIndex, getCircularOffset } from '@/lib/platform-utils'

export interface ShowcaseSlide {
  src: string
  prompt: string
  label: string
  cropClass: string
  model?: string
  dimensions?: string
}

interface SwipePreviewDeckProps {
  slides: ShowcaseSlide[]
  initialIndex?: number
}

export function SwipePreviewDeck({ slides, initialIndex = 3 }: SwipePreviewDeckProps) {
  const safeInitial = slides.length > 0 ? initialIndex % slides.length : 0
  const [activeIndex, setActiveIndex] = useState(safeInitial)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [liked, setLiked] = useState<Record<number, boolean>>({})

  const dragStartX = useRef<number | null>(null)
  const pointerIdRef = useRef<number | null>(null)

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slides.length)
  }, [slides.length])

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)
  }, [slides.length])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow clicks on links & buttons inside the card without intercepting
    if ((e.target as HTMLElement).closest('a, button')) return
    dragStartX.current = e.clientX
    pointerIdRef.current = e.pointerId
    setIsDragging(true)
    setDragOffset(0)
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore if pointer capture is unavailable
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStartX.current === null) return
    const delta = e.clientX - dragStartX.current
    // Dampen extreme drags so card stays natural
    setDragOffset(Math.max(-220, Math.min(220, delta)))
  }

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    const nextIdx = resolveSwipeIndex({
      currentIndex: activeIndex,
      totalSlides: slides.length,
      dragOffsetPx: dragOffset,
      thresholdPx: 44,
    })
    setActiveIndex(nextIdx)
    setDragOffset(0)
    setIsDragging(false)
    dragStartX.current = null
    if (pointerIdRef.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(pointerIdRef.current)
      } catch {
        // Ignore
      }
      pointerIdRef.current = null
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      goNext()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goPrev()
    }
  }

  const toggleLike = (idx: number) => {
    setLiked((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  if (slides.length === 0) return null
  const activeSlide = slides[activeIndex]
  const cleanPrompt = activeSlide.prompt.replace(/"/g, '')

  return (
    <div className="mx-auto mt-8 max-w-4xl sm:mt-10">
      {/* Swipe deck stage */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Pictura generated showcase"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={`relative mx-auto select-none overflow-hidden px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:px-6 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{ touchAction: 'pan-y' }}
      >
        <div className="relative mx-auto h-[230px] w-full max-w-[480px] sm:h-[305px]">
          {slides.map((slide, idx) => {
            const offset = getCircularOffset(idx, activeIndex, slides.length)
            const isCenter = offset === 0
            const isVisible = Math.abs(offset) <= 1

            // Horizontal position: center sits at 0, side cards peek cleanly behind with intact rounded edges
            const baseTranslatePercent = offset * 58
            const scale = isCenter ? 1 : 0.86
            const opacity = isCenter ? 1 : isVisible ? 0.62 : 0
            const zIndex = isCenter ? 30 : isVisible ? 20 : 10
            const dragShift = isCenter ? dragOffset : dragOffset * 0.45

            return (
              <div
                key={slide.src}
                aria-hidden={!isCenter}
                onClick={() => {
                  if (!isCenter && Math.abs(dragOffset) < 6) {
                    setActiveIndex(idx)
                  }
                }}
                className={`absolute inset-0 overflow-hidden rounded-2xl border bg-card ${
                  isCenter
                    ? 'border-border'
                    : 'border-border/70 cursor-pointer hover:opacity-80'
                }`}
                style={{
                  transform: `translate3d(calc(${baseTranslatePercent}% + ${dragShift}px), 0, 0) scale(${scale})`,
                  opacity,
                  zIndex,
                  pointerEvents: isVisible ? 'auto' : 'none',
                  transition: isDragging
                    ? 'none'
                    : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease',
                }}
              >
                <Image
                  src={slide.src}
                  alt={`${slide.label}: ${slide.prompt.replace(/"/g, '')}`}
                  fill
                  loading="eager"
                  priority={isCenter}
                  draggable={false}
                  sizes="(min-width: 768px) 540px, 92vw"
                  className={`object-cover pointer-events-none ${slide.cropClass}`}
                />

                {isCenter && (
                  <>
                    {/* Top-left quiet label */}
                    <span className="absolute left-3 top-3 rounded-lg bg-foreground/80 px-2.5 py-1 text-[11px] font-medium text-background">
                      {slide.label}
                    </span>

                    {/* Top-right Download & Like controls */}
                    <div className="absolute right-3 top-3 flex items-center gap-1.5">
                      <a
                        href={slide.src}
                        download
                        aria-label={`Download ${slide.label} image`}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-card/95 border border-border text-foreground transition-colors hover:bg-primary hover:text-primary-foreground hover:border-primary"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => toggleLike(idx)}
                        aria-pressed={Boolean(liked[idx])}
                        aria-label={liked[idx] ? `Unlike ${slide.label} image` : `Like ${slide.label} image`}
                        className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                          liked[idx]
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-card/95 border-border text-foreground hover:border-primary hover:text-primary'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${liked[idx] ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {/* Bottom-right subtle Pictura mark */}
                    <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-foreground/80 px-2 py-1">
                      <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-primary text-primary-foreground">
                        <PicturaIcon size={9} />
                      </span>
                      <span className="text-[11px] font-medium text-background">Pictura</span>
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Realistic caption, swipe controls, and instant Try in Studio dock */}
      <div className="mx-auto mt-3 max-w-[540px] rounded-2xl border border-border bg-card p-3 sm:p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span className="font-mono font-medium text-foreground tabular-nums">
                {String(activeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeSlide.model || 'pi-1.5-turbo'}</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden font-mono tabular-nums sm:inline">
                {activeSlide.dimensions || '1024 × 1024'}
              </span>
            </div>
            <p className="mt-1 truncate text-xs font-medium text-foreground sm:text-sm">
              {cleanPrompt}
            </p>
          </div>

          <Link
            href={`/studio?prompt=${encodeURIComponent(cleanPrompt)}`}
            className="inline-flex h-8 flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Try prompt
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Swipe navigation bar + tactile progress segments */}
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/60 pt-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <MoveHorizontal className="h-3.5 w-3.5 text-primary" />
            <span>Swipe or drag cards</span>
          </div>

          {/* Interactive segmented bar */}
          <div className="flex items-center gap-1" role="tablist" aria-label="Select preview card">
            {slides.map((slide, idx) => {
              const isSelected = idx === activeIndex
              return (
                <button
                  key={slide.src}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`View ${slide.label} preview`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    isSelected ? 'w-6 bg-primary' : 'w-2 bg-border hover:bg-muted-foreground/40'
                  }`}
                />
              )
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous preview"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next preview"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Compact 4-item stats strip cleanly aligned beneath */}
      <div className="mx-auto mt-4 grid max-w-[540px] grid-cols-2 gap-2 sm:mt-5 sm:grid-cols-4 sm:gap-2.5">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CircleDollarSign className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold leading-tight text-foreground sm:text-sm">Free</p>
            <p className="text-[11px] text-muted-foreground">Forever</p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Clock className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold leading-tight text-foreground tabular-nums sm:text-sm">10s</p>
            <p className="text-[11px] text-muted-foreground">Generation</p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ImageIcon className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold leading-tight text-foreground sm:text-sm">HD</p>
            <p className="text-[11px] text-muted-foreground">Quality</p>
          </div>
        </div>

        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2 transition-colors hover:border-primary/40"
        >
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <GitHubIcon className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold leading-tight text-foreground sm:text-sm">Open</p>
            <p className="text-[11px] text-muted-foreground">Source</p>
          </div>
        </a>
      </div>
    </div>
  )
}
