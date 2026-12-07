'use client'

import { useMemo } from 'react'
import {
  buildCelebrationSvg,
  getFormatSpec,
  type CelebrationDesignState,
} from '@/lib/celebration-templates'

interface CelebrationCanvasProps {
  design: CelebrationDesignState
  className?: string
  alt?: string
}

/**
 * Renders a crisp, flat vector preview of any seasonal flyer, greeting card,
 * story invite, or celebration logo using an isolated SVG data URI.
 */
export function CelebrationCanvas({ design, className = '', alt }: CelebrationCanvasProps) {
  const spec = getFormatSpec(design.format)

  const dataUri = useMemo(() => {
    const svg = buildCelebrationSvg(design)
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  }, [design])

  return (
    <div
      className={`overflow-hidden rounded-xl border border-border bg-card ${className}`}
      style={{ aspectRatio: `${spec.width} / ${spec.height}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUri}
        alt={alt || design.headline || 'Seasonal celebration design preview'}
        className="h-full w-full block object-contain"
        draggable={false}
      />
    </div>
  )
}

function slugifyFilename(value: string): string {
  const clean = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return clean || 'pictura-celebration'
}

export function downloadCelebrationSvg(design: CelebrationDesignState) {
  const svg = buildCelebrationSvg(design)
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${slugifyFilename(design.headline)}-${design.format}.svg`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadCelebrationPng(
  design: CelebrationDesignState,
  scale: number = 2
): Promise<void> {
  const spec = getFormatSpec(design.format)
  const svg = buildCelebrationSvg(design)
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Failed to render image'))
      el.src = url
    })

    const canvas = document.createElement('canvas')
    canvas.width = spec.width * scale
    canvas.height = spec.height * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')

    ctx.scale(scale, scale)
    ctx.drawImage(img, 0, 0, spec.width, spec.height)

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png', 1)
    )
    if (!pngBlob) throw new Error('Failed to generate PNG')

    const pngUrl = URL.createObjectURL(pngBlob)
    const link = document.createElement('a')
    link.href = pngUrl
    link.download = `${slugifyFilename(design.headline)}-${design.format}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(pngUrl), 1000)
  } finally {
    URL.revokeObjectURL(url)
  }
}
