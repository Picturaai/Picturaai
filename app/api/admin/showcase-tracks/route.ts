import { randomUUID } from 'crypto'
import { NextResponse } from 'next/server'
import { requireAdminSession, verifySameOriginRequest } from '@/lib/admin-auth'
import {
  DEFAULT_SHOWCASE_TRACKS,
  getShowcaseTracks,
  isSafeMediaUrl,
  resetShowcaseTracks,
  saveShowcaseTracks,
  storeShowcaseMediaFile,
  validateTrackMetadata,
  type ShowcaseTrack,
} from '@/lib/showcase-tracks'

export async function GET() {
  const session = await requireAdminSession('admin')
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const tracks = await getShowcaseTracks()
  return NextResponse.json({ tracks })
}

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  }

  const session = await requireAdminSession('admin')
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const formData = await request.formData()
    const replaceIdRaw = formData.get('replaceId')
    const replaceId = typeof replaceIdRaw === 'string' && replaceIdRaw.trim() ? replaceIdRaw.trim() : null

    const metaCheck = validateTrackMetadata({
      title: formData.get('title'),
      vibe: formData.get('vibe'),
      bpm: formData.get('bpm'),
      prompt: formData.get('prompt'),
      durationLabel: formData.get('durationLabel'),
    })

    if (!metaCheck.ok) {
      return NextResponse.json({ error: metaCheck.error }, { status: 400 })
    }

    const existingTracks = await getShowcaseTracks()
    const existingTarget = replaceId ? existingTracks.find((t) => t.id === replaceId) : null

    if (replaceId && !existingTarget) {
      return NextResponse.json({ error: 'Track to replace was not found.' }, { status: 404 })
    }

    const audioEntry = formData.get('audio')
    const coverEntry = formData.get('cover')
    const existingCoverUrl = formData.get('coverUrl')

    let audioUrl = existingTarget?.src ?? ''
    if (audioEntry instanceof File && audioEntry.size > 0) {
      const uploadedAudio = await storeShowcaseMediaFile(audioEntry, 'audio')
      if (!uploadedAudio.ok) {
        return NextResponse.json({ error: uploadedAudio.error }, { status: 400 })
      }
      audioUrl = uploadedAudio.url
    } else if (!existingTarget) {
      return NextResponse.json({ error: 'Please upload an audio file (MP3, WAV, OGG, M4A, or WebM).' }, { status: 400 })
    }

    let coverUrl = existingTarget?.cover ?? DEFAULT_SHOWCASE_TRACKS[0].cover
    if (coverEntry instanceof File && coverEntry.size > 0) {
      const uploadedCover = await storeShowcaseMediaFile(coverEntry, 'cover')
      if (!uploadedCover.ok) {
        return NextResponse.json({ error: uploadedCover.error }, { status: 400 })
      }
      coverUrl = uploadedCover.url
    } else if (typeof existingCoverUrl === 'string' && existingCoverUrl.trim()) {
      if (!isSafeMediaUrl(existingCoverUrl)) {
        return NextResponse.json({ error: 'Invalid cover image URL.' }, { status: 400 })
      }
      coverUrl = existingCoverUrl.trim()
    }

    const nextTrack: ShowcaseTrack = {
      id: existingTarget ? existingTarget.id : `track-${randomUUID().slice(0, 8)}`,
      title: metaCheck.value.title,
      vibe: metaCheck.value.vibe,
      bpm: metaCheck.value.bpm,
      prompt: metaCheck.value.prompt,
      durationLabel: metaCheck.value.durationLabel,
      src: audioUrl,
      cover: coverUrl,
      updatedAt: new Date().toISOString(),
      isCustom: true,
    }

    let nextTracks: ShowcaseTrack[]
    if (existingTarget) {
      nextTracks = existingTracks.map((t) => (t.id === existingTarget.id ? nextTrack : t))
    } else {
      // Keep the homepage showcase grid crisp (max 12 tracks)
      nextTracks = [nextTrack, ...existingTracks].slice(0, 12)
    }

    await saveShowcaseTracks(nextTracks)
    return NextResponse.json({ success: true, track: nextTrack, tracks: nextTracks })
  } catch (error) {
    console.error('[AdminShowcaseTracks] POST error:', error)
    return NextResponse.json({ error: 'Failed to save showcase track.' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  }

  const session = await requireAdminSession('admin')
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  if (searchParams.get('reset') === 'true') {
    const tracks = await resetShowcaseTracks()
    return NextResponse.json({ success: true, tracks })
  }

  const id = searchParams.get('id')?.trim()
  if (!id) {
    return NextResponse.json({ error: 'Track id is required.' }, { status: 400 })
  }

  const existingTracks = await getShowcaseTracks()
  if (existingTracks.length <= 1) {
    return NextResponse.json({ error: 'At least one showcase track must remain active.' }, { status: 400 })
  }

  const nextTracks = existingTracks.filter((t) => t.id !== id)
  await saveShowcaseTracks(nextTracks)
  return NextResponse.json({ success: true, tracks: nextTracks })
}
