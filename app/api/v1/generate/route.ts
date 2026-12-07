import { NextRequest } from 'next/server'
import {
  authenticateApiKey,
  insufficientCredits,
  recordApiUsage,
} from '@/lib/api-key-auth'
import {
  API_V1_LOCAL_PRICES,
  API_V1_MODELS,
  API_V1_MODEL_LOCAL_PRICES,
  MODEL_PRICES_USD,
  STARTER_CREDITS_USD,
  apiV1Error,
  apiV1Json,
  apiV1OptionsResponse,
  applyStyleToPrompt,
  getModelCreditCost,
  getModelUsdCost,
  normalizeGenerateResponse,
  parseImageDimensions,
  parseJsonBody,
} from '@/lib/api-v1-utils'
import {
  ImageEngineError,
  generateWithPicturaEngine,
} from '@/lib/image-generation-engine'
import { persistImageUrl } from '@/lib/image-data'

export async function OPTIONS() {
  return apiV1OptionsResponse()
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateApiKey(request)
    if (!auth.ok) return auth.response

    const parsedBody = await parseJsonBody(request)
    if (!parsedBody.ok) return parsedBody.response

    const {
      prompt,
      model = 'pi-1.5-turbo',
      size,
      width,
      height,
      style,
      style_preset,
      negative_prompt,
    } = parsedBody.data

    if (typeof prompt !== 'string' || prompt.trim().length === 0) {
      return apiV1Error('prompt is required and must be a non-empty string', 400, 'missing_prompt')
    }

    const trimmedPrompt = prompt.trim()
    if (trimmedPrompt.length > 2000) {
      return apiV1Error('prompt must be 2000 characters or fewer', 400, 'prompt_too_long')
    }

    const resolvedModel = typeof model === 'string' && model.trim() ? model.trim() : 'pi-1.5-turbo'

    const dims = parseImageDimensions({ size, width, height })
    if (!dims.ok) {
      return apiV1Error(dims.error, 400, 'invalid_dimensions')
    }

    const costInLocalCurrency = getModelCreditCost(resolvedModel, auth.context.currency, 1)
    const usdEquivalent = getModelUsdCost(resolvedModel, 1)
    const noCredits = insufficientCredits(auth.context, costInLocalCurrency, true)
    if (noCredits) return noCredits

    const finalPrompt = applyStyleToPrompt(
      trimmedPrompt,
      typeof style === 'string' ? style : typeof style_preset === 'string' ? style_preset : undefined,
      typeof negative_prompt === 'string' ? negative_prompt : undefined
    )

    const startTime = Date.now()
    let rawImageUrl: string
    try {
      const result = await generateWithPicturaEngine(
        finalPrompt,
        dims.width,
        dims.height,
        resolvedModel
      )
      rawImageUrl = result.url
    } catch (error) {
      if (error instanceof ImageEngineError) {
        return apiV1Error(error.message, error.status, error.code)
      }
      console.error('[Pictura API v1] Engine generation failed:', error)
      return apiV1Error(
        'Image generation failed. Please try again shortly.',
        502,
        'generation_failed'
      )
    }

    const finalUrl = await persistImageUrl(rawImageUrl, 'pictura/api-v1').catch(() => rawImageUrl)
    const generationTimeMs = Date.now() - startTime
    const imageId = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

    const newBalance = await recordApiUsage({
      developerId: auth.context.developerId,
      endpoint: '/v1/generate',
      model: resolvedModel,
      creditsUsed: costInLocalCurrency,
      usdEquivalent,
      generationTimeMs,
      promptLength: trimmedPrompt.length,
      requestData: {
        prompt: trimmedPrompt.slice(0, 200),
        model: resolvedModel,
        size: dims.size,
      },
      description: `API generation (${resolvedModel}): ${trimmedPrompt.slice(0, 50)}`,
    })

    return apiV1Json(
      normalizeGenerateResponse({
        id: imageId,
        url: finalUrl,
        prompt: trimmedPrompt,
        model: resolvedModel,
        width: dims.width,
        height: dims.height,
        creditsUsed: costInLocalCurrency,
        creditsRemaining: newBalance,
        currency: auth.context.currency,
        generationTimeMs,
      })
    )
  } catch (error) {
    console.error('[Pictura API v1] Generate error:', error)
    return apiV1Error('Internal server error', 500, 'internal_error')
  }
}

export async function GET() {
  return apiV1Json({
    status: 'ok',
    service: 'Pictura AI',
    version: 'v1',
    engine: 'Pictura Image Engine 1.5',
    endpoints: [
      { method: 'POST', path: '/api/v1/generate', description: 'Generate an image from a text prompt' },
      { method: 'GET', path: '/api/v1/models', description: 'List available models and capabilities' },
      { method: 'POST', path: '/api/v1/batch', description: 'Create an asynchronous batch generation job' },
      { method: 'GET', path: '/api/v1/batch/:id', description: 'Get status and outputs for a batch job' },
      { method: 'POST', path: '/api/v1/enhance-prompt', description: 'Expand a prompt into detailed art direction' },
      { method: 'POST', path: '/api/v1/remove-background', description: 'Remove image background' },
      { method: 'POST', path: '/api/v1/upscale', description: 'Upscale an image 2x-4x' },
    ],
    models: API_V1_MODELS,
    pricing: {
      starter_credits_usd: STARTER_CREDITS_USD,
      per_model_usd: MODEL_PRICES_USD,
      per_model_local: API_V1_MODEL_LOCAL_PRICES,
      local_prices: API_V1_LOCAL_PRICES,
    },
  })
}
