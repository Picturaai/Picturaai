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
          error: 'Sign in or create a free account to transcribe audio.',
          code: 'AUTH_REQUIRED',
        },
        { status: 401 }
      )
    }

    const clientIp = getClientIp(req.headers)
    const rate = checkRateLimit(`voice-stt:${developer.id}:${clientIp}`, 20, 10 * 60 * 1000)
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

    const audioFile = formData.get('audio')
    if (!(audioFile instanceof File)) {
      return NextResponse.json({ error: 'Please attach an audio file to transcribe.' }, { status: 400 })
    }

    const checked = validateAudioUpload({
      size: audioFile.size,
      type: audioFile.type,
      name: audioFile.name,
    })
    if (!checked.ok) {
      return NextResponse.json({ error: checked.error }, { status: 400 })
    }

    const apiKey = getVoiceApiKey()
    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'Voice transcription service is not configured on the server.',
          code: 'VOICE_ENGINE_NOT_CONFIGURED',
        },
        { status: 503 }
      )
    }

    const language = typeof formData.get('language') === 'string'
      ? String(formData.get('language')).trim().slice(0, 10)
      : ''

    const upstreamForm = new FormData()
    upstreamForm.append('audio', audioFile, checked.data.safeName)
    if (language && language !== 'auto') {
      upstreamForm.append('language', language)
    }
    upstreamForm.append('ignore_timestamps', 'false')

    const upstream = await fetch(`${FISH_AUDIO_BASE_URL}/v1/asr`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        model: 'transcribe-2-pro',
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
              : `Audio transcription failed (${upstream.status}).`,
          detail: errText.slice(0, 240),
        },
        { status: upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502 }
      )
    }

    const data = await upstream.json()
    return NextResponse.json({
      text: typeof data?.text === 'string' ? data.text : '',
      duration: typeof data?.duration === 'number' ? data.duration : 0,
      segments: Array.isArray(data?.segments) ? data.segments : [],
      provider: 'pictura-voice',
      model: 'transcribe-2-pro',
    })
  } catch (error) {
    console.error('Voice STT error:', error)
    return NextResponse.json(
      { error: 'Unable to transcribe audio right now. Please try again.' },
      { status: 500 }
    )
  }
}
