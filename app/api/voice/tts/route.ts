import { NextRequest, NextResponse } from 'next/server'
import {
  validateTtsPayload,
  buildFishTtsRequest,
  getAudioContentType,
  getVoiceApiKey,
  getModelFallbackChain,
  FISH_AUDIO_BASE_URL,
  type FishTtsModel,
} from '@/lib/fish-audio'
import { checkRateLimit, getClientIp } from '@/lib/security-utils'
import { getAuthenticatedDeveloper } from '@/lib/developer-session'

export async function POST(req: NextRequest) {
  try {
    const developer = await getAuthenticatedDeveloper(req)
    if (!developer) {
      return NextResponse.json(
        {
          error: 'Sign in or create a free account to generate and preview studio voices.',
          code: 'AUTH_REQUIRED',
        },
        { status: 401 }
      )
    }

    const clientIp = getClientIp(req.headers)
    const rate = checkRateLimit(`voice-tts:${developer.id}:${clientIp}`, 35, 10 * 60 * 1000)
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
          error:
            'Voice synthesis API key is not configured on this server. Add FISH_AUDIO_API_KEY to your environment variables to enable live studio voices.',
          code: 'VOICE_ENGINE_NOT_CONFIGURED',
        },
        { status: 503 }
      )
    }

    const modelsToTry = getModelFallbackChain(validated.data.model)
    let upstream: Response | null = null
    let usedModel: FishTtsModel = validated.data.model
    let lastErrorText = ''

    // Cascade across Pro and Free-tier models (e.g. s3-pro -> s3-pro-free -> s2.1-pro-free -> s2-pro -> s1)
    for (const candidateModel of modelsToTry) {
      const reqSpec = buildFishTtsRequest({ ...validated.data, model: candidateModel }, apiKey)
      const res = await fetch(reqSpec.url, {
        method: 'POST',
        headers: reqSpec.headers,
        body: JSON.stringify(reqSpec.body),
      })

      if (res.ok) {
        upstream = res
        usedModel = candidateModel
        break
      }

      lastErrorText = await res.text().catch(() => '')
      upstream = res

      // Stop immediately on invalid API key (401)
      if (res.status === 401) {
        break
      }

      // If strict body fields caused a 400/422, retry this model once with minimal spec body
      if (res.status === 400 || res.status === 422) {
        const minimalBody: Record<string, unknown> = {
          text: validated.data.text,
          format: validated.data.format,
        }
        if (validated.data.referenceId) {
          minimalBody.reference_id = validated.data.referenceId
        }
        const minimalRes = await fetch(`${FISH_AUDIO_BASE_URL}/v1/tts`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            model: candidateModel,
          },
          body: JSON.stringify(minimalBody),
        })
        if (minimalRes.ok) {
          upstream = minimalRes
          usedModel = candidateModel
          break
        }
        lastErrorText = await minimalRes.text().catch(() => lastErrorText)
        upstream = minimalRes
      }
    }

    // Final fallback: if a specific reference_id was unavailable upstream, retry cleanly without reference_id
    if ((!upstream || !upstream.ok) && validated.data.referenceId && upstream?.status !== 401) {
      for (const candidateModel of ['s3-pro-free', 's2-pro', 's1'] as FishTtsModel[]) {
        const defaultRes = await fetch(`${FISH_AUDIO_BASE_URL}/v1/tts`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            model: candidateModel,
          },
          body: JSON.stringify({
            text: validated.data.text,
            format: validated.data.format,
          }),
        })
        if (defaultRes.ok) {
          upstream = defaultRes
          usedModel = candidateModel
          break
        }
        lastErrorText = await defaultRes.text().catch(() => lastErrorText)
        upstream = defaultRes
      }
    }

    if (!upstream || !upstream.ok) {
      const status = upstream?.status || 502
      return NextResponse.json(
        {
          error:
            status === 401
              ? 'Voice API key was rejected. Check your server environment configuration.'
              : status === 402
                ? 'Voice API credit balance is insufficient. Check your voice API credits.'
                : `Voice synthesis failed (${status}).`,
          detail: lastErrorText.slice(0, 240),
        },
        { status: status >= 400 && status < 500 ? status : 502 }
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
        'X-Voice-Model': usedModel,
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
