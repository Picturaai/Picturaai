import { NextRequest, NextResponse } from 'next/server'
import { FISH_AUDIO_BASE_URL, getVoiceApiKey, validateAudioUpload } from '@/lib/fish-audio'
import { checkRateLimit, getClientIp } from '@/lib/security-utils'
import { getAuthenticatedDeveloper } from '@/lib/developer-session'

export async function POST(req: NextRequest) {
  try {
    const developer = await getAuthenticatedDeveloper(req)
    if (!developer) {
      return NextResponse.json(
        {
          error: 'Sign in or create a free account to clone custom voices.',
          code: 'AUTH_REQUIRED',
        },
        { status: 401 }
      )
    }

    const clientIp = getClientIp(req.headers)
    const rate = checkRateLimit(`voice-clone:${developer.id}:${clientIp}`, 10, 15 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit reached. Try again in ${rate.retryAfterSec}s.` },
        { status: 429 }
      )
    }

    const formData = await req.formData().catch(() => null)
    if (!formData) {
      return NextResponse.json({ error: 'Invalid multipart form data.' }, { status: 400 })
    }

    const titleRaw = typeof formData.get('title') === 'string' ? String(formData.get('title')).trim() : ''
    const descriptionRaw =
      typeof formData.get('description') === 'string' ? String(formData.get('description')).trim() : ''
    const voiceFile = formData.get('voice')

    if (!titleRaw || titleRaw.length < 2) {
      return NextResponse.json({ error: 'Please enter a name for your cloned voice.' }, { status: 400 })
    }

    if (!(voiceFile instanceof File)) {
      return NextResponse.json(
        { error: 'Please record or upload a clean audio sample (10–30 seconds recommended).' },
        { status: 400 }
      )
    }

    const checked = validateAudioUpload({
      size: voiceFile.size,
      type: voiceFile.type,
      name: voiceFile.name,
    })
    if (!checked.ok) {
      return NextResponse.json({ error: checked.error }, { status: 400 })
    }

    const apiKey = getVoiceApiKey()
    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'Voice cloning service is not configured on the server.',
          code: 'VOICE_ENGINE_NOT_CONFIGURED',
        },
        { status: 503 }
      )
    }

    const upstreamForm = new FormData()
    upstreamForm.append('type', 'tts')
    upstreamForm.append('title', titleRaw.slice(0, 64))
    upstreamForm.append('description', descriptionRaw.slice(0, 200) || 'Created via Pictura Voice Studio')
    upstreamForm.append('visibility', 'private')
    upstreamForm.append('train_mode', 'fast')
    upstreamForm.append('voices', voiceFile, checked.data.safeName)

    const upstream = await fetch(`${FISH_AUDIO_BASE_URL}/model`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: upstreamForm,
    })

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '')
      return NextResponse.json(
        {
          error:
            upstream.status === 401
              ? 'Voice API key was rejected. Check your server environment configuration.'
              : `Voice cloning failed (${upstream.status}).`,
          detail: errText.slice(0, 240),
        },
        { status: upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502 }
      )
    }

    const created = await upstream.json()
    const referenceId = String(created?._id || created?.id || '')

    return NextResponse.json({
      success: true,
      referenceId,
      title: String(created?.title || titleRaw),
      state: String(created?.state || 'trained'),
      provider: 'pictura-voice',
    })
  } catch (error) {
    console.error('Voice clone error:', error)
    return NextResponse.json(
      { error: 'Unable to clone voice right now. Please try again.' },
      { status: 500 }
    )
  }
}
