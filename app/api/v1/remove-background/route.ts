import { NextRequest } from 'next/server'
import {
  authenticateApiKey,
  insufficientCredits,
  recordApiUsage,
} from '@/lib/api-key-auth'
import {
  apiV1Error,
  apiV1Json,
  apiV1OptionsResponse,
  getUtilityCreditCost,
  getUtilityUsdCost,
  parseJsonBody,
  validateSafeImageUrl,
} from '@/lib/api-v1-utils'
import { persistImageUrl } from '@/lib/image-data'
import { firstSuccessful } from '@/lib/provider-fallback'
import { runReplicatePrediction } from '@/lib/replicate'

const TIMEOUT_MS = 35_000

async function removeWithRemoveBg(imageUrl: string, isDataUrl: boolean): Promise<string> {
  const apiKey = process.env.REMOVE_BG_API_KEY
  if (!apiKey) throw new Error('Remove.bg not configured')

  const payload = isDataUrl
    ? {
        image_file_b64: imageUrl.split(',')[1] || '',
        size: 'auto',
        format: 'png',
      }
    : {
        image_url: imageUrl,
        size: 'auto',
        format: 'png',
      }

  const response = await fetch('https://api.remove.bg/v1.0/removebg', {
    method: 'POST',
    headers: {
      'X-Api-Key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`Remove.bg failed (${response.status})`)

  const imageBuffer = await response.arrayBuffer()
  return `data:image/png;base64,${Buffer.from(imageBuffer).toString('base64')}`
}

function removeWithReplicate(imageUrl: string): Promise<string> {
  return runReplicatePrediction(
    'cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003',
    { image: imageUrl }
  )
}

async function removeWithFal(imageUrl: string): Promise<string> {
  const apiKey = process.env.FAL_KEY
  if (!apiKey) throw new Error('Fal not configured')

  const response = await fetch('https://fal.run/fal-ai/birefnet', {
    method: 'POST',
    headers: {
      Authorization: `Key ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ image_url: imageUrl }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`Fal failed (${response.status})`)
  const data = await response.json()
  if (data.image?.url) return data.image.url
  throw new Error('No result from Fal')
}

export async function OPTIONS() {
  return apiV1OptionsResponse()
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateApiKey(request)
    if (!auth.ok) return auth.response

    const parsedBody = await parseJsonBody(request)
    if (!parsedBody.ok) return parsedBody.response

    const rawImageInput = parsedBody.data.image_url ?? parsedBody.data.image
    const validatedImage = validateSafeImageUrl(rawImageInput)
    if (!validatedImage.ok) {
      return apiV1Error(validatedImage.error, 400, 'invalid_image_url')
    }

    const creditCost = getUtilityCreditCost('remove-background', auth.context.currency, 1)
    const noCredits = insufficientCredits(auth.context, creditCost, true)
    if (noCredits) return noCredits

    const hasProvider = Boolean(
      process.env.FAL_KEY || process.env.REPLICATE_API_TOKEN || process.env.REMOVE_BG_API_KEY
    )
    if (!hasProvider) {
      return apiV1Error(
        'No background removal provider API keys are configured on this server',
        503,
        'no_providers_configured'
      )
    }

    const startTime = Date.now()
    const resultUrl = await firstSuccessful(
      [
        () => removeWithFal(validatedImage.value),
        () => removeWithReplicate(validatedImage.value),
        () => removeWithRemoveBg(validatedImage.value, validatedImage.isDataUrl),
      ],
      'Background removal'
    )

    if (!resultUrl) {
      return apiV1Error('Background removal failed across all providers', 502, 'provider_failed')
    }

    const finalUrl = await persistImageUrl(resultUrl, 'pictura/bg-removed').catch(() => resultUrl)
    const generationTimeMs = Date.now() - startTime

    const creditsRemaining = await recordApiUsage({
      developerId: auth.context.developerId,
      endpoint: '/v1/remove-background',
      model: 'bg-removal',
      creditsUsed: creditCost,
      usdEquivalent: getUtilityUsdCost('remove-background', 1),
      generationTimeMs,
      description: 'API background removal',
    })

    return apiV1Json({
      success: true,
      url: finalUrl,
      image_url: finalUrl,
      imageUrl: finalUrl,
      credits_used: creditCost,
      creditsUsed: creditCost,
      credits_remaining: creditsRemaining,
      currency: auth.context.currency,
      generation_time_ms: generationTimeMs,
      data: {
        url: finalUrl,
        imageUrl: finalUrl,
        creditsUsed: creditCost,
      },
    })
  } catch (error) {
    console.error('[Pictura API v1] Background removal error:', error)
    return apiV1Error('Internal server error', 500, 'internal_error')
  }
}
