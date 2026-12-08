import { NextRequest, NextResponse } from 'next/server'
import {
  FISH_AUDIO_BASE_URL,
  buildFishTtsRequest,
  getModelFallbackChain,
  getVoiceApiKey,
  type FishTtsModel,
} from '@/lib/fish-audio'
import { getVoiceShowcasePreset } from '@/lib/voice-showcase-presets'
import { checkRateLimit, getClientIp } from '@/lib/security-utils'

// In-memory cache for the 4 fixed homepage voice showcase presets so visitors get instant replay
const showcaseAudioCache = new Map<string, { buffer: ArrayBuffer; model: string; createdAt: number }>()
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour

export async function GET(req: NextRequest) {
  try {
    const presetId = req.nextUrl.searchParams.get('preset')
    const preset = getVoiceShowcasePreset(presetId)

    if (!preset) {
      return NextResponse.json(
        { error: 'Unknown voice showcase preset.' },
        { status: 400 }
      )
    }

    // Serve from server memory cache immediately when warm
    const cached = showcaseAudioCache.get(preset.id)
    if (cached && Date.now() - cached.createdAt < CACHE_TTL_MS) {
      return new NextResponse(cached.buffer, {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=3600',
          'X-Voice-Provider': 'pictura-voice',
          'X-Voice-Model': cached.model,
          'X-Voice-Cache': 'hit',
        },
      })
    }

    const clientIp = getClientIp(req.headers)
    const rate = checkRateLimit(`voice-showcase:${clientIp}`, 40, 10 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Please wait ${rate.retryAfterSec}s before previewing more samples.` },
        { status: 429 }
      )
    }

    const apiKey = getVoiceApiKey()
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Voice preview engine is not configured on this server.' },
        { status: 503 }
      )
    }

    const modelsToTry: FishTtsModel[] = Array.from(
      new Set<FishTtsModel>(['s3-pro-free', ...getModelFallbackChain('s3-pro')])
    )
    let upstream: Response | null = null
    let usedModel: FishTtsModel = 's3-pro-free'

    for (const candidateModel of modelsToTry) {
      const reqSpec = buildFishTtsRequest(
        {
          text: preset.script,
          referenceId: preset.referenceId,
          model: candidateModel,
          format: 'mp3',
          speed: 1.0,
          volume: 0,
        },
        apiKey
      )

      const res = await fetch(reqSpec.url, {
        method: 'POST',
        headers: reqSpec.headers,
        body: JSON.stringify(reqSpec.body),
        signal: AbortSignal.timeout(9000),
      }).catch(() => null)

      if (!res) continue

      if (res.ok) {
        upstream = res
        usedModel = candidateModel
        break
      }

      upstream = res
      if (res.status === 401) break

      if (res.status === 400 || res.status === 422) {
        const minimalBody: Record<string, unknown> = {
          text: preset.script,
          format: 'mp3',
        }
        if (preset.referenceId) {
          minimalBody.reference_id = preset.referenceId
        }
        const minimalRes = await fetch(`${FISH_AUDIO_BASE_URL}/v1/tts`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            model: candidateModel,
          },
          body: JSON.stringify(minimalBody),
          signal: AbortSignal.timeout(9000),
        }).catch(() => null)
        if (minimalRes?.ok) {
          upstream = minimalRes
          usedModel = candidateModel
          break
        }
        if (minimalRes) upstream = minimalRes
      }
    }

    // Fallback without reference_id if the specific persona ID is unavailable upstream
    if ((!upstream || !upstream.ok) && preset.referenceId && upstream?.status !== 401) {
      for (const candidateModel of ['s3-pro-free', 's2-pro', 's1'] as FishTtsModel[]) {
        const fallbackRes = await fetch(`${FISH_AUDIO_BASE_URL}/v1/tts`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            model: candidateModel,
          },
          body: JSON.stringify({
            text: preset.script,
            format: 'mp3',
          }),
        })
        if (fallbackRes.ok) {
          upstream = fallbackRes
          usedModel = candidateModel
          break
        }
        upstream = fallbackRes
      }
    }

    if (!upstream || !upstream.ok) {
      return NextResponse.json(
        { error: 'Unable to synthesize showcase sample right now.' },
        { status: upstream?.status && upstream.status < 500 ? upstream.status : 502 }
      )
    }

    const audioBuffer = await upstream.arrayBuffer()
    showcaseAudioCache.set(preset.id, {
      buffer: audioBuffer,
      model: usedModel,
      createdAt: Date.now(),
    })

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=3600',
        'X-Voice-Provider': 'pictura-voice',
        'X-Voice-Model': usedModel,
        'X-Voice-Cache': 'miss',
      },
    })
  } catch (error) {
    console.error('Voice showcase preview error:', error)
    return NextResponse.json(
      { error: 'Unable to load voice preview right now.' },
      { status: 500 }
    )
  }
}
