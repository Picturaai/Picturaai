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
  validateScaleFactor,
} from '@/lib/api-v1-utils'
import { decodeDataUrl, persistImageUrl } from '@/lib/image-data'
import { firstSuccessful } from '@/lib/provider-fallback'
import { runReplicatePrediction } from '@/lib/replicate'

const TIMEOUT_MS = 40_000

function upscaleWithReplicate(imageUrl: string, scale: number): Promise<string> {
  return runReplicatePrediction(
    'nightmareai/real-esrgan:42fed1c4974146d4d2414e2be2c5277c7fcf05fcc3a73abf41610695738c1d7b',
    { image: imageUrl, scale: Math.min(scale, 4), face_enhance: true },
    { maxAttempts: 120 }
  )
}

async function upscaleWithFal(imageUrl: string, scale: number): Promise<string> {
  const apiKey = process.env.FAL_KEY
  if (!apiKey) throw new Error('Fal not configured')

  const response = await fetch('https://fal.run/fal-ai/clarity-upscaler', {
    method: 'POST',
    headers: {
      Authorization: `Key ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      image_url: imageUrl,
      scale: Math.min(scale, 4),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`Fal failed (${response.status})`)
  const data = await response.json()
  if (data.image?.url) return data.image.url
  throw new Error('No result from Fal')
}

async function upscaleWithDeepAI(imageUrl: string): Promise<string> {
  const apiKey = process.env.DEEPAI_API_KEY
  if (!apiKey) throw new Error('DeepAI not configured')

  const response = await fetch('https://api.deepai.org/api/torch-srgan', {
    method: 'POST',
    headers: { 'api-key': apiKey },
    body: new URLSearchParams({ image: imageUrl }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`DeepAI failed (${response.status})`)
  const data = await response.json()
  if (data.output_url) return data.output_url
  throw new Error('No result from DeepAI')
}

async function upscaleWithStability(imageUrl: string, isDataUrl: boolean): Promise<string> {
  const apiKey = process.env.STABILITY_API_KEY
  if (!apiKey) throw new Error('Stability not configured')

  let blob: Blob
  if (isDataUrl) {
    const decoded = decodeDataUrl(imageUrl)
    if (!decoded) throw new Error('Invalid base64 image data')
    const mimeMatch = imageUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,/i)
    blob = new Blob([new Uint8Array(decoded)], { type: mimeMatch?.[1] || 'image/png' })
  } else {
    const imageResponse = await fetch(imageUrl, {
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    })
    if (!imageResponse.ok) throw new Error('Failed to fetch source image')
    const imageBuffer = await imageResponse.arrayBuffer()
    blob = new Blob([imageBuffer], { type: 'image/png' })
  }

  const formData = new FormData()
  formData.append('image', blob, 'image.png')
  formData.append('width', '2048')

  const response = await fetch(
    'https://api.stability.ai/v1/generation/esrgan-v1-x2plus/image-to-image/upscale',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      body: formData,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }
  )

  if (!response.ok) throw new Error(`Stability failed (${response.status})`)
  const data = await response.json()
  if (data.artifacts?.[0]?.base64) {
    return `data:image/png;base64,${data.artifacts[0].base64}`
  }
  throw new Error('No result from Stability')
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

    const validatedScale = validateScaleFactor(parsedBody.data.scale)
    if (!validatedScale.ok) {
      return apiV1Error(validatedScale.error, 400, 'invalid_scale')
    }

    const creditCost = getUtilityCreditCost('upscale', auth.context.currency, 1)
    const noCredits = insufficientCredits(auth.context, creditCost, true)
    if (noCredits) return noCredits

    const hasProvider = Boolean(
      process.env.FAL_KEY ||
        process.env.REPLICATE_API_TOKEN ||
        process.env.STABILITY_API_KEY ||
        process.env.DEEPAI_API_KEY
    )
    if (!hasProvider) {
      return apiV1Error(
        'No upscaling provider API keys are configured on this server',
        503,
        'no_providers_configured'
      )
    }

    const startTime = Date.now()
    const resultUrl = await firstSuccessful(
      [
        () => upscaleWithFal(validatedImage.value, validatedScale.scale),
        () => upscaleWithReplicate(validatedImage.value, validatedScale.scale),
        () => upscaleWithStability(validatedImage.value, validatedImage.isDataUrl),
        () => upscaleWithDeepAI(validatedImage.value),
      ],
      'Upscale'
    )

    if (!resultUrl) {
      return apiV1Error('Upscaling failed across all providers', 502, 'provider_failed')
    }

    const finalUrl = await persistImageUrl(resultUrl, 'pictura/upscaled').catch(() => resultUrl)
    const generationTimeMs = Date.now() - startTime

    const creditsRemaining = await recordApiUsage({
      developerId: auth.context.developerId,
      endpoint: '/v1/upscale',
      model: `upscale-${validatedScale.scale}x`,
      creditsUsed: creditCost,
      usdEquivalent: getUtilityUsdCost('upscale', 1),
      generationTimeMs,
      description: `API upscale (${validatedScale.scale}x)`,
    })

    return apiV1Json({
      success: true,
      url: finalUrl,
      image_url: finalUrl,
      imageUrl: finalUrl,
      scale: validatedScale.scale,
      credits_used: creditCost,
      creditsUsed: creditCost,
      credits_remaining: creditsRemaining,
      currency: auth.context.currency,
      generation_time_ms: generationTimeMs,
      data: {
        url: finalUrl,
        imageUrl: finalUrl,
        scale: validatedScale.scale,
        creditsUsed: creditCost,
      },
    })
  } catch (error) {
    console.error('[Pictura API v1] Upscale error:', error)
    return apiV1Error('Internal server error', 500, 'internal_error')
  }
}
