import { NextRequest, NextResponse } from 'next/server'
import {
  validateTtsPayload,
  buildFishTtsRequest,
  getAudioContentType,
  getVoiceApiKey,
} from '@/lib/fish-audio'
import { checkRateLimit, getClientIp } from '@/lib/security-utils'

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req.headers)
    const rate = checkRateLimit(`voice-tts:${clientIp}`, 25, 10 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit reached. Try again in ${rate.retryAfterSec}s.` },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => null)
    const validated = validateTtsPayload(body)
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 })
    }

    const apiKey = getVoiceApiKey()
    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'Voice synthesis service is not configured on the server.',
          code: 'VOICE_ENGINE_NOT_CONFIGURED',
          fallbackAvailable: true,
        },
        { status: 503 }
      )
    }

    const primaryReq = buildFishTtsRequest(validated.data, apiKey)
    let upstream = await fetch(primaryReq.url, {
      method: 'POST',
      headers: primaryReq.headers,
      body: JSON.stringify(primaryReq.body),
    })

    // Graceful retry with default studio speaker if a specific reference_id is unavailable upstream
    if (!upstream.ok && validated.data.referenceId && (upstream.status === 404 || upstream.status === 400)) {
      const fallbackReq = buildFishTtsRequest(
        { ...validated.data, referenceId: undefined },
        apiKey
      )
      upstream = await fetch(fallbackReq.url, {
        method: 'POST',
        headers: fallbackReq.headers,
        body: JSON.stringify(fallbackReq.body),
      })
    }

    if (!upstream.ok) {
      const errorText = await upstream.text().catch(() => '')
      return NextResponse.json(
        {
          error:
            upstream.status === 401
              ? 'Voice API key was rejected. Check your server environment configuration.'
              : `Voice synthesis failed (${upstream.status}).`,
          detail: errorText.slice(0, 240),
        },
        { status: upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502 }
      )
    }

    const audioBuffer = await upstream.arrayBuffer()
    const contentType = getAudioContentType(validated.data.format)

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
        'X-Voice-Provider': 'pictura-voice',
        'X-Voice-Model': validated.data.model,
      },
    })
  } catch (error) {
    console.error('Voice TTS error:', error)
    return NextResponse.json(
      { error: 'Unable to synthesize speech right now. Please try again.' },
      { status: 500 }
    )
  }
}
