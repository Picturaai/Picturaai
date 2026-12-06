'use client'

import { useEffect, useState } from 'react'
import { Image as ImageIcon, RefreshCw } from 'lucide-react'
import { buildFallbackImageUrl } from '@/lib/studio-gallery'

interface StudioMediaImageProps {
  src: string
  alt: string
  className?: string
  loading?: 'lazy' | 'eager'
}

/**
 * Resilient Studio image renderer:
 * 1. Loads directly with referrerPolicy="no-referrer" and async decoding.
 * 2. If direct loading fails (CORS/R2/hotlink), automatically falls back once
 *    through /api/download-image so generated creations remain visible.
 * 3. Never silently hides images with display:none; exposes a clean retry state.
 */
export function StudioMediaImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  loading = 'lazy',
}: StudioMediaImageProps) {
  const [activeSrc, setActiveSrc] = useState(src)
  const [triedFallback, setTriedFallback] = useState(false)
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setActiveSrc(src)
    setTriedFallback(false)
    setFailed(false)
    setLoaded(false)
  }, [src])

  const handleError = () => {
    if (!triedFallback) {
      const fallbackUrl = buildFallbackImageUrl(src)
      if (fallbackUrl && fallbackUrl !== activeSrc) {
        setTriedFallback(true)
        setActiveSrc(fallbackUrl)
        return
      }
    }
    setFailed(true)
  }

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation()
    const separator = activeSrc.includes('?') ? '&' : '?'
    setFailed(false)
    setLoaded(false)
    setActiveSrc(`${activeSrc}${separator}_r=${Date.now()}`)
  }

  if (!src || failed) {
    return (
      <div className="flex h-full min-h-[160px] w-full flex-col items-center justify-center gap-2 bg-secondary/40 p-4 text-center">
        <ImageIcon className="h-7 w-7 text-muted-foreground/50" />
        <p className="text-xs text-muted-foreground">Could not display image</p>
        {src && (
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        )}
      </div>
    )
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={handleError}
      className={`${className} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-90'}`}
    />
  )
}
