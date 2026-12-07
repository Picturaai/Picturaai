'use client'

import React, { useState, useRef, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, Heart } from 'lucide-react'
import { PicturaIcon } from './pictura-logo'
import { resolveSwipeIndex } from '@/lib/platform-utils'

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

const SWIPE_THRESHOLD = 68
const FLY_OFF_DISTANCE = 460

/**
 * Realistic dating-app style physical photo card deck.
 * Full-bleed dark-backed photography (zero white card edges), realistic drag-pivot tilt physics,
 * and zero bottom chrome outside the stacked deck.
 */
export function SwipePreviewDeck({ slides, initialIndex = 0 }: SwipePreviewDeckProps) {
  const count = slides.length
  const safeInitial = count > 0 ? initialIndex % count : 0
  const [activeIndex, setActiveIndex] = useState(safeInitial)
  const [dragX, setDragX] = useState(0)
  const [dragY, setDragY] = useState(0)
  const [grabSign, setGrabSign] = useState<1 | -1>(1)
  const [isDragging, setIsDragging] = useState(false)
  const [flyDirection, setFlyDirection] = useState<-1 | 0 | 1>(0)
  const [liked, setLiked] = useState<Record<number, boolean>>({})

  const startPosRef = useRef<{ x: number; y: number } | null>(null)
  const pointerIdRef = useRef<number | null>(null)
  const animatingRef = useRef(false)
  const draggedDistanceRef = useRef(0)

  const commitSwipe = useCallback(
    (direction: -1 | 1) => {
      if (animatingRef.current || count <= 1) return
      animatingRef.current = true

      if (direction === 1) {
        setLiked((prev) => ({ ...prev, [activeIndex]: true }))
      }

      setFlyDirection(direction)
      setIsDragging(false)

      window.setTimeout(() => {
        setActiveIndex((prev) =>
          resolveSwipeIndex({
            currentIndex: prev,
            totalSlides: count,
            dragOffsetPx: -100,
            thresholdPx: 40,
          })
        )
        setFlyDirection(0)
        setDragX(0)
        setDragY(0)
        animatingRef.current = false
      }, 250)
    },
    [activeIndex, count]
  )

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animatingRef.current) return
    if ((e.target as HTMLElement).closest('a, button')) return
    const rect = e.currentTarget.getBoundingClientRect()
    const relY = e.clientY - rect.top
    setGrabSign(relY < rect.height * 0.55 ? 1 : -1)
    pointerIdRef.current = e.pointerId
    startPosRef.current = { x: e.clientX, y: e.clientY }
    draggedDistanceRef.current = 0
    setIsDragging(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !startPosRef.current) return
    const dx = e.clientX - startPosRef.current.x
    const dy = (e.clientY - startPosRef.current.y) * 0.28
    draggedDistanceRef.current = Math.max(draggedDistanceRef.current, Math.abs(dx))
    setDragX(dx)
    setDragY(dy)
  }

  const finishDrag = () => {
    if (!isDragging) return
    startPosRef.current = null
    pointerIdRef.current = null

    if (Math.abs(dragX) >= SWIPE_THRESHOLD) {
      commitSwipe(dragX > 0 ? 1 : -1)
    } else {
      setIsDragging(false)
      setDragX(0)
      setDragY(0)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      commitSwipe(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      commitSwipe(-1)
    }
  }

  const toggleLike = (idx: number) => {
    setLiked((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  if (count === 0) return null

  const stackSize = Math.min(4, count)
  const stackIndices = Array.from({ length: stackSize }, (_, depth) => (activeIndex + depth) % count)
  const dragProgress = Math.min(1, Math.abs(dragX) / 115)

  return (
    <div
      data-testid="swipe-preview-deck"
      className="mx-auto mt-9 w-full max-w-[318px] sm:mt-11 sm:max-w-[356px]"
    >
      <div
        role="region"
        aria-roledescription="swipeable card deck"
        aria-label="Pictura generated visual deck — drag or press arrow keys to swipe"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={`relative mx-auto h-[420px] w-full select-none outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-3xl sm:h-[468px] ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{ touchAction: 'pan-y' }}
      >
        {/* Render back-to-front so top card sits highest */}
        {[...stackIndices].reverse().map((slideIdx) => {
          const depth = stackIndices.indexOf(slideIdx)
          const slide = slides[slideIdx]
          const isTop = depth === 0

          // Realistic fanned card stack angles so full-bleed photos peek cleanly from behind
          const restTransforms = [
            { x: 0, y: 0, rot: 0, scale: 1 },
            { x: 16, y: 8, rot: 4.2, scale: 0.96 },
            { x: -16, y: 14, rot: -4.2, scale: 0.92 },
            { x: 6, y: 20, rot: 1.8, scale: 0.88 },
          ]

          const rest = restTransforms[depth] || restTransforms[3]
          const nextRest = restTransforms[Math.max(0, depth - 1)]

          const pull = flyDirection !== 0 ? 1 : dragProgress
          const x = isTop
            ? flyDirection !== 0
              ? flyDirection * FLY_OFF_DISTANCE
              : dragX
            : rest.x + (nextRest.x - rest.x) * pull
          const y = isTop
            ? flyDirection !== 0
              ? 32
              : dragY
            : rest.y + (nextRest.y - rest.y) * pull
          const rot = isTop
            ? flyDirection !== 0
              ? flyDirection * 20
              : dragX * 0.06 * grabSign
            : rest.rot + (nextRest.rot - rest.rot) * pull
          const scale = isTop ? 1 : rest.scale + (nextRest.scale - rest.scale) * pull
          const opacity = isTop ? (flyDirection !== 0 ? 0 : 1) : depth === 3 ? 0.65 : 1

          const cleanPrompt = slide.prompt.replace(/"/g, '')
          const showSaveStamp = isTop && dragX > 26
          const showNextStamp = isTop && dragX < -26

          return (
            <div
              key={`${slide.src}-${slideIdx}`}
              aria-hidden={!isTop}
              data-testid={isTop ? 'active-swipe-card' : undefined}
              onClick={() => {
                if (isTop && draggedDistanceRef.current < 8 && !isDragging) {
                  commitSwipe(-1)
                }
              }}
              className="absolute inset-0 overflow-hidden rounded-3xl border border-[#2C241F] bg-[#161210]"
              style={{
                zIndex: 40 - depth * 10,
                transform: `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${scale})`,
                opacity,
                pointerEvents: isTop ? 'auto' : 'none',
                transition:
                  isTop && isDragging
                    ? 'none'
                    : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
              }}
            >
              <Image
                src={slide.src}
                alt={`${slide.label}: ${cleanPrompt}`}
                fill
                loading="eager"
                priority={depth <= 2}
                draggable={false}
                sizes="(min-width: 640px) 360px, 320px"
                className={`object-cover pointer-events-none ${slide.cropClass}`}
              />

              {/* Subtle dim tint on stacked background cards so the front card pops naturally */}
              {!isTop && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[#14100E]"
                  style={{ opacity: Math.max(0, depth * 0.14 * (1 - pull)) }}
                />
              )}

              {/* Top row inside card: category label + card counter */}
              {isTop && (
                <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1613]/82 px-2.5 py-1 text-[11px] font-medium text-[#FAF6F1]">
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-primary text-primary-foreground">
                      <PicturaIcon size={9} />
                    </span>
                    <span>{slide.label}</span>
                  </span>

                  <span
                    data-testid="swipe-slide-counter"
                    className="rounded-full bg-[#1B1613]/82 px-2.5 py-1 font-mono text-[10px] font-medium text-[#FAF6F1] tabular-nums"
                  >
                    {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                  </span>
                </div>
              )}

              {/* Dating-style swipe feedback stamp */}
              {showSaveStamp && (
                <div
                  className="pointer-events-none absolute left-5 top-16 -rotate-12 rounded-xl border-2 border-primary bg-[#1B1613]/92 px-3 py-1 text-xs font-bold tracking-widest text-primary uppercase"
                  style={{ opacity: Math.min(1, (dragX - 24) / 60) }}
                >
                  Saved
                </div>
              )}
              {showNextStamp && (
                <div
                  className="pointer-events-none absolute right-5 top-16 rotate-12 rounded-xl border-2 border-[#FAF6F1] bg-[#1B1613]/92 px-3 py-1 text-xs font-bold tracking-widest text-[#FAF6F1] uppercase"
                  style={{ opacity: Math.min(1, (Math.abs(dragX) - 24) / 60) }}
                >
                  Next
                </div>
              )}

              {/* Compact flat info bar inside card bottom */}
              {isTop && (
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2.5 rounded-2xl border border-white/12 bg-[#161210]/90 px-3.5 py-2.5 text-[#FAF6F1]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[#FAF6F1] sm:text-[13px]">
                      {cleanPrompt}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#D2C4B7]">
                      {slide.model || 'pi-1.5-turbo'} · Drag to swipe
                    </p>
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleLike(slideIdx)
                      }}
                      aria-pressed={Boolean(liked[slideIdx])}
                      aria-label={liked[slideIdx] ? `Unlike ${slide.label}` : `Like ${slide.label}`}
                      className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                        liked[slideIdx]
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-white/20 bg-white/10 text-[#FAF6F1] hover:border-primary'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${liked[slideIdx] ? 'fill-current' : ''}`} />
                    </button>
                    <Link
                      href={`/studio?prompt=${encodeURIComponent(cleanPrompt)}`}
                      prefetch={false}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Try ${slide.label} prompt in Studio`}
                      className="flex h-8 items-center gap-1 rounded-full bg-primary px-3 text-[11px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
                    >
                      Try
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
