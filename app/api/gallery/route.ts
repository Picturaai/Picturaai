import { NextResponse } from 'next/server'
import { getOrCreateSessionId } from '@/lib/session'
import { readJsonObject } from '@/lib/storage'
import { appendMediaToGallery, getGalleryPath } from '@/lib/gallery'
import type { GeneratedMedia } from '@/lib/types'

export const dynamic = 'force-dynamic'

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  Pragma: 'no-cache',
  Vary: 'Cookie',
}

// GET - Load user's saved gallery media (images + videos)
export async function GET(request: Request) {
  try {
    const sessionId = await getOrCreateSessionId(request)
    const galleryPath = getGalleryPath(sessionId)

    const media = await readJsonObject<GeneratedMedia[]>(galleryPath)
    const images = Array.isArray(media) ? media : []
    return NextResponse.json({ images, sessionId }, { headers: NO_STORE_HEADERS })
  } catch (error) {
    // Reporting an empty gallery here would look like "you have no images";
    // fail loudly so the client can distinguish an outage from an empty gallery.
    console.error('Gallery load error:', error)
    return NextResponse.json(
      { error: 'Failed to load gallery' },
      { status: 503, headers: NO_STORE_HEADERS }
    )
  }
}

// POST - Save media to user's gallery
export async function POST(request: Request) {
  try {
    const sessionId = await getOrCreateSessionId(request)
    const mediaItem: GeneratedMedia = await request.json()

    if (!mediaItem.url || !mediaItem.prompt) {
      return NextResponse.json(
        { error: 'Invalid media data' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    await appendMediaToGallery(sessionId, mediaItem)

    const galleryPath = getGalleryPath(sessionId)
    const media = (await readJsonObject<GeneratedMedia[]>(galleryPath)) || []

    return NextResponse.json(
      { success: true, count: media.length, sessionId },
      { headers: NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Gallery save error:', error)
    return NextResponse.json(
      { error: 'Failed to save' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}
