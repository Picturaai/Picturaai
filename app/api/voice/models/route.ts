import { NextRequest, NextResponse } from 'next/server'
import {
  CURATED_VOICE_PERSONAS,
  FISH_AUDIO_BASE_URL,
  normalizeFishModelsResponse,
} from '@/lib/fish-audio'

export async function GET(req: NextRequest) {
  const apiKey = process.env.FISH_AUDIO_API_KEY?.trim()
  const search = req.nextUrl.searchParams.get('q')?.trim().slice(0, 64) || ''
  const language = req.nextUrl.searchParams.get('language')?.trim().slice(0, 10) || ''

  if (!apiKey) {
    return NextResponse.json({
      configured: false,
      voices: CURATED_VOICE_PERSONAS,
      provider: 'curated',
    })
  }

  try {
    const params = new URLSearchParams({
      page_size: '18',
      page_number: '1',
      sort_by: 'score',
    })
    if (search) params.set('title', search)
    if (language && language !== 'all') params.set('language', language)

    const upstream = await fetch(`${FISH_AUDIO_BASE_URL}/model?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      cache: 'no-store',
    })

    if (!upstream.ok) {
      return NextResponse.json({
        configured: true,
        voices: CURATED_VOICE_PERSONAS,
        provider: 'curated',
      })
    }

    const payload = await upstream.json()
    const fishVoices = normalizeFishModelsResponse(payload)

    return NextResponse.json({
      configured: true,
      voices: [...CURATED_VOICE_PERSONAS, ...fishVoices],
      provider: 'fish-audio',
    })
  } catch {
    return NextResponse.json({
      configured: Boolean(apiKey),
      voices: CURATED_VOICE_PERSONAS,
      provider: 'curated',
    })
  }
}
