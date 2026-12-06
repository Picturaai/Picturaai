import type { GeneratedMedia } from './types'

export const LEGACY_UNSCOPED_GALLERY_KEY = 'pictura_images'
const SCOPED_GALLERY_PREFIX = 'pictura_gallery_v2_'
const SESSION_ID_PATTERN = /^[a-zA-Z0-9_-]{4,128}$/

/**
 * Validates that a session identifier is safe to use as a storage key segment
 * without path traversal, empty prefixes, or cross-session collisions.
 */
export function isSafeSessionId(sessionId: string | null | undefined): sessionId is string {
  if (!sessionId || typeof sessionId !== 'string') return false
  return SESSION_ID_PATTERN.test(sessionId.trim())
}

/**
 * Returns the browser storage key strictly scoped to a specific server session.
 */
export function getScopedGalleryStorageKey(sessionId: string): string | null {
  if (!isSafeSessionId(sessionId)) return null
  return `${SCOPED_GALLERY_PREFIX}${sessionId.trim()}`
}

/**
 * Resolves a proxy fallback URL when a direct remote image URL fails to render
 * in the browser (for example due to CORS, hotlink protection, or R2 headers).
 * Returns null if the URL cannot or should not be proxied again.
 */
export function buildFallbackImageUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/api/download-image') ||
    trimmed.startsWith('/')
  ) {
    return null
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return `/api/download-image?url=${encodeURIComponent(parsed.toString())}`
  } catch {
    return null
  }
}

/**
 * Matches only blobs belonging to an exact JSON storage key (either the exact
 * pathname or a legacy Vercel Blob random-suffixed variant of that exact key).
 */
export function matchesExactJsonBlobKey(pathname: string, exactKey: string): boolean {
  if (!pathname || !exactKey) return false
  if (pathname === exactKey) return true
  if (!exactKey.endsWith('.json') || !pathname.endsWith('.json')) return false

  const base = exactKey.slice(0, -5)
  if (!pathname.startsWith(`${base}-`)) return false

  const suffix = pathname.slice(base.length + 1, -5)
  return /^[a-zA-Z0-9]{4,64}$/.test(suffix)
}

/**
 * Deduplicates media entries by (url, type, normalized prompt) and sorts newest first.
 */
export function dedupeAndSortMedia(items: GeneratedMedia[]): GeneratedMedia[] {
  const seen = new Set<string>()
  const unique: GeneratedMedia[] = []

  for (const item of items) {
    if (!item || !item.url) continue
    const key = `${item.url}::${item.type}::${(item.prompt || '').trim()}`
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(item)
  }

  return unique.sort((a, b) => {
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0
    const safeA = Number.isFinite(timeA) ? timeA : 0
    const safeB = Number.isFinite(timeB) ? timeB : 0
    return safeB - safeA
  })
}
