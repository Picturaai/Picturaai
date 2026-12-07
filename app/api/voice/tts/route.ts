import { NextRequest, NextResponse } from 'next/server'
import {
  validateTtsPayload,
  buildFishTtsRequest,
  getAudioContentType,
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

    const apiKey = process.env.FISH_AUDIO_API_KEY?.trim()
    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'FISH_AUDIO_API_KEY is not configured on the server.',
          code: 'FISH_AUDIO_NOT_CONFIGURED',
          fallbackAvailable: true,
        },
        { status: 503 }
      )
    }

    const fishReq = buildFishTtsRequest(validated.data, apiKey)
    const upstream = await fetch(fishReq.url, {
      method: 'POST',
      headers: fishReq.headers,
      body: JSON.stringify(fishReq.body),
    })

    if (!upstream.ok) {
      const errorText = await upstream.text().catch(() => '')
      return NextResponse.json(
        {
          error:
            upstream.status === 401
              ? 'Fish Audio API key was rejected. Check FISH_AUDIO_API_KEY.'
              : `Fish Audio synthesis failed (${upstream.status}).`,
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
        'X-Voice-Provider': 'fish-audio',
        'X-Voice-Model': validated.data.model,
      },
    })
  } catch (error) {
    console.error('Fish Audio TTS error:', error)
    return NextResponse.json(
      { error: 'Unable to synthesize speech right now. Please try again.' },
      { status: 500 }
    )
  }
}
