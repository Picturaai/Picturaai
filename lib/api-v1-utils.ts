import { NextResponse } from 'next/server'
import {
  MODEL_PRICES_USD,
  STARTER_CREDITS_USD,
  UTILITY_PRICES_USD,
  convertUsdToLocal,
  getModelLocalPrice,
  getModelLocalPriceMap,
  getModelUsdPrice,
  getUtilityLocalPrice,
  type UtilityOperation,
} from './pricing'

/** Base unit reference price (Pictura pi-1.0 = ₦1 NGN / $0.0006 USD) */
export const COST_PER_IMAGE_USD = MODEL_PRICES_USD['pi-1.0']

/** Local currency price table for the base pi-1.0 model (₦1 NGN equivalent) */
export const API_V1_LOCAL_PRICES: Record<string, number> = getModelLocalPriceMap('pi-1.0')

/** Local currency price tables per model */
export const API_V1_MODEL_LOCAL_PRICES: Record<string, Record<string, number>> = {
  'pi-1.0': getModelLocalPriceMap('pi-1.0'),
  'pi-1.5-turbo': getModelLocalPriceMap('pi-1.5-turbo'),
  'pi-2.0-pro': getModelLocalPriceMap('pi-2.0-pro'),
  'pi-atelier': getModelLocalPriceMap('pi-atelier'),
  'picturagen-v2.5': getModelLocalPriceMap('picturagen-v2.5'),
  'picturasound-v1': getModelLocalPriceMap('picturasound-v1'),
  's3-pro': getModelLocalPriceMap('s3-pro'),
}

export { MODEL_PRICES_USD, STARTER_CREDITS_USD, UTILITY_PRICES_USD }

export interface ApiModelDefinition {
  id: string
  name: string
  description: string
  priceUsd: number
  creditCost: number
  defaultSize: string
  minDimension: number
  maxDimension: number
  capabilities: string[]
  recommended: boolean
}

export const API_V1_MODELS: readonly ApiModelDefinition[] = [
  {
    id: 'pi-1.5-turbo',
    name: 'Pictura 1.5 Turbo',
    description: 'Fast, high-detail image generation with automatic multi-provider failover (₦3 / image)',
    priceUsd: MODEL_PRICES_USD['pi-1.5-turbo'],
    creditCost: 3,
    defaultSize: '1024x1024',
    minDimension: 256,
    maxDimension: 2048,
    capabilities: ['text-to-image', 'styles', 'high-resolution'],
    recommended: true,
  },
  {
    id: 'pi-1.0',
    name: 'Pictura 1.0',
    description: 'Balanced foundational image generation model optimized for consistent compositions (₦1 / image)',
    priceUsd: MODEL_PRICES_USD['pi-1.0'],
    creditCost: 1,
    defaultSize: '1024x1024',
    minDimension: 256,
    maxDimension: 2048,
    capabilities: ['text-to-image', 'styles'],
    recommended: false,
  },
  {
    id: 'pi-2.0-pro',
    name: 'Pictura pi-2.0 Pro',
    description: 'High-precision visual reasoning model tuned for crisp typography, studio packaging, and architectural detail (₦4 / image)',
    priceUsd: MODEL_PRICES_USD['pi-2.0-pro'],
    creditCost: 4,
    defaultSize: '1024x1024',
    minDimension: 256,
    maxDimension: 2048,
    capabilities: ['text-to-image', 'photorealism', 'typography'],
    recommended: true,
  },
  {
    id: 'pi-atelier',
    name: 'Pictura Atelier',
    description: 'Expressive editorial and painterly synthesis model tuned for book covers, concept art, and rich color palettes (₦3 / image)',
    priceUsd: MODEL_PRICES_USD['pi-atelier'],
    creditCost: 3,
    defaultSize: '1024x1024',
    minDimension: 256,
    maxDimension: 2048,
    capabilities: ['text-to-image', 'artistic', 'editorial'],
    recommended: false,
  },
  {
    id: 'picturasound-v1',
    name: 'PicturaSound v1 (Beta)',
    description: 'Text-to-audio music & vocal synthesis producing 44.1 kHz stereo tracks from natural prompts (₦5 / audio)',
    priceUsd: MODEL_PRICES_USD['picturasound-v1'],
    creditCost: 5,
    defaultSize: '44.1kHz-stereo',
    minDimension: 0,
    maxDimension: 0,
    capabilities: ['text-to-audio', 'music', 'vocals', 'beta'],
    recommended: true,
  },
] as const

export const API_V1_STYLE_PROMPTS: Record<string, string> = {
  photorealistic: 'photorealistic, highly detailed, sharp focus, natural lighting, professional photography',
  anime: 'anime illustration style, expressive linework, vibrant palette, finely detailed',
  'oil-painting': 'classical oil painting, rich textured brushwork, museum quality',
  '3d-render': '3D render, volumetric studio lighting, detailed materials, crisp reflections',
  watercolor: 'watercolor painting, soft washes, textured paper grain, delicate brushwork',
  'pixel-art': 'pixel art, crisp 16-bit sprite craft, cohesive color palette',
  sketch: 'hand-drawn graphite pencil sketch, clean hatching, editorial illustration',
  cyberpunk: 'cyberpunk aesthetic, neon reflections, atmospheric rain, futuristic architecture',
  fantasy: 'epic fantasy concept art, atmospheric depth, luminous details',
  minimalist: 'minimalist editorial design, clean geometry, balanced negative space',
  vintage: 'vintage analog film photograph, natural grain, warm nostalgic color tones',
}

export const API_V1_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
}

export function apiV1OptionsResponse(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: API_V1_CORS_HEADERS,
  })
}

export function apiV1Json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: API_V1_CORS_HEADERS,
  })
}

export function apiV1Error(
  message: string,
  status: number,
  code?: string,
  extra?: Record<string, unknown>
): NextResponse {
  return apiV1Json(
    {
      success: false,
      error: message,
      ...(code ? { code } : {}),
      ...(extra ?? {}),
    },
    status
  )
}

export async function parseJsonBody(
  request: Request
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; response: NextResponse }> {
  try {
    const raw = await request.json()
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return {
        ok: false,
        response: apiV1Error('Request body must be a JSON object', 400, 'invalid_body'),
      }
    }
    return { ok: true, data: raw as Record<string, unknown> }
  } catch {
    return {
      ok: false,
      response: apiV1Error('Invalid JSON in request body', 400, 'invalid_json'),
    }
  }
}

export function parseBearerApiKey(authHeader: string | null | undefined): string | null {
  if (!authHeader) return null
  const match = authHeader.match(/^Bearer\s+(.+)$/i)
  if (!match) return null
  const token = match[1].trim()
  return token.length > 0 ? token : null
}

export function getCreditCost(currency: string | null | undefined, multiplier = 1): number {
  return getModelLocalPrice('pi-1.0', currency, multiplier)
}

export function getModelUsdCost(modelId: string | null | undefined, count = 1): number {
  return Number((getModelUsdPrice(modelId) * count).toFixed(4))
}

export function getModelCreditCost(
  modelId: string | null | undefined,
  currency: string | null | undefined,
  count = 1
): number {
  return getModelLocalPrice(modelId, currency, count)
}

export function getUtilityUsdCost(operation: UtilityOperation, count = 1): number {
  return Number((UTILITY_PRICES_USD[operation] * count).toFixed(4))
}

export function getUtilityCreditCost(
  operation: UtilityOperation,
  currency: string | null | undefined,
  count = 1
): number {
  return getUtilityLocalPrice(operation, currency, count)
}

export type DimensionParseResult =
  | { ok: true; width: number; height: number; size: string }
  | { ok: false; error: string }

export function parseImageDimensions(input: {
  size?: unknown
  width?: unknown
  height?: unknown
}): DimensionParseResult {
  const MIN = 256
  const MAX = 2048

  let width = 1024
  let height = 1024

  const hasExplicitSize = typeof input.size === 'string' && input.size.trim().length > 0
  const hasWidth = input.width !== undefined && input.width !== null && input.width !== ''
  const hasHeight = input.height !== undefined && input.height !== null && input.height !== ''

  if (hasWidth || hasHeight) {
    const parsedW = hasWidth ? Number(input.width) : 1024
    const parsedH = hasHeight ? Number(input.height) : 1024
    if (!Number.isFinite(parsedW) || !Number.isFinite(parsedH)) {
      return { ok: false, error: 'width and height must be valid numbers' }
    }
    width = Math.round(parsedW)
    height = Math.round(parsedH)
  } else if (hasExplicitSize) {
    const match = (input.size as string).trim().match(/^(\d{3,4})\s*[x*X]\s*(\d{3,4})$/)
    if (!match) {
      return { ok: false, error: 'size must be in "WIDTHxHEIGHT" format, e.g. "1024x1024"' }
    }
    width = Number(match[1])
    height = Number(match[2])
  } else if (input.size !== undefined && input.size !== null) {
    return { ok: false, error: 'size must be a string in "WIDTHxHEIGHT" format' }
  }

  if (width < MIN || width > MAX || height < MIN || height > MAX) {
    return { ok: false, error: `Image dimensions must be between ${MIN} and ${MAX} pixels` }
  }

  return { ok: true, width, height, size: `${width}x${height}` }
}

export function applyStyleToPrompt(
  prompt: string,
  style?: string | null,
  negativePrompt?: string | null
): string {
  let finalPrompt = prompt.trim()
  const styleKey = typeof style === 'string' ? style.trim().toLowerCase() : ''

  if (styleKey && styleKey !== 'none') {
    const styleDescriptor = API_V1_STYLE_PROMPTS[styleKey] || `${styleKey} style`
    if (!finalPrompt.toLowerCase().includes(styleDescriptor.toLowerCase())) {
      finalPrompt = `${finalPrompt}, ${styleDescriptor}`
    }
  }

  const neg = typeof negativePrompt === 'string' ? negativePrompt.trim() : ''
  if (neg && !finalPrompt.toLowerCase().includes('avoid:')) {
    finalPrompt = `${finalPrompt}. Avoid: ${neg}`
  }

  return finalPrompt
}

function isPrivateOrLocalIp(host: string): boolean {
  const clean = host.replace(/^\[|\]$/g, '').toLowerCase()

  if (
    clean === 'localhost' ||
    clean === '0.0.0.0' ||
    clean === '::1' ||
    clean === '::' ||
    clean.endsWith('.localhost') ||
    clean.endsWith('.local') ||
    clean.endsWith('.internal') ||
    clean.endsWith('.lan')
  ) {
    return true
  }

  // IPv6 private/link-local/mapped ranges
  if (
    clean.startsWith('fe80:') ||
    clean.startsWith('fc') ||
    clean.startsWith('fd') ||
    clean.startsWith('::ffff:')
  ) {
    return true
  }

  // IPv4 literal check
  const ipv4Match = clean.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])]
    if (a === 10) return true
    if (a === 127) return true
    if (a === 0) return true
    if (a === 169 && b === 254) return true
    if (a === 192 && b === 168) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 100 && b >= 64 && b <= 127) return true
  }

  return false
}

export type ImageUrlValidationResult =
  | { ok: true; value: string; isDataUrl: boolean }
  | { ok: false; error: string }

/**
 * Validates that an input image is either a safe public HTTP(S) URL (blocking
 * loopback, link-local, metadata, and private RFC1918 hosts) or a valid image
 * base64 data URL.
 */
export function validateSafeImageUrl(input: unknown): ImageUrlValidationResult {
  if (typeof input !== 'string' || input.trim().length === 0) {
    return { ok: false, error: 'image_url (or image) is required' }
  }

  const trimmed = input.trim()

  if (trimmed.startsWith('data:')) {
    const validDataUri = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)
    if (!validDataUri) {
      return { ok: false, error: 'Data URL must be a base64-encoded PNG, JPEG, or WebP image' }
    }
    if (trimmed.length > 20 * 1024 * 1024) {
      return { ok: false, error: 'Base64 image exceeds maximum allowed size' }
    }
    return { ok: true, value: trimmed, isDataUrl: true }
  }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return { ok: false, error: 'image_url must be a valid http(s) URL or base64 image data URI' }
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'image_url must use http or https protocol' }
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'image_url must not contain embedded credentials' }
  }

  if (isPrivateOrLocalIp(parsed.hostname)) {
    return { ok: false, error: 'image_url cannot reference local or private network addresses' }
  }

  return { ok: true, value: parsed.toString(), isDataUrl: false }
}

export function validateBatchPrompts(
  prompts: unknown,
  maxBatchSize: number
): { ok: true; prompts: string[] } | { ok: false; error: string } {
  if (!Array.isArray(prompts) || prompts.length === 0) {
    return { ok: false, error: 'prompts must be a non-empty array of strings' }
  }

  if (prompts.length > maxBatchSize) {
    return {
      ok: false,
      error: `Batch size exceeds limit. Maximum ${maxBatchSize} prompts allowed for your plan`,
    }
  }

  const cleaned: string[] = []
  for (let i = 0; i < prompts.length; i++) {
    const item = prompts[i]
    if (typeof item !== 'string' || item.trim().length === 0) {
      return { ok: false, error: `Prompt at index ${i} must be a non-empty string` }
    }
    const trimmed = item.trim()
    if (trimmed.length > 2000) {
      return { ok: false, error: `Prompt at index ${i} exceeds the 2000 character limit` }
    }
    cleaned.push(trimmed)
  }

  return { ok: true, prompts: cleaned }
}

export function validateScaleFactor(scale: unknown): { ok: true; scale: number } | { ok: false; error: string } {
  if (scale === undefined || scale === null || scale === '') {
    return { ok: true, scale: 2 }
  }
  const num = Number(scale)
  if (!Number.isInteger(num) || num < 2 || num > 4) {
    return { ok: false, error: 'scale must be an integer between 2 and 4' }
  }
  return { ok: true, scale: num }
}

export function normalizeGenerateResponse(params: {
  id: string
  url: string
  prompt: string
  model: string
  width: number
  height: number
  creditsUsed: number
  creditsRemaining: number
  currency: string
  generationTimeMs: number
  createdAt?: string
}) {
  const size = `${params.width}x${params.height}`
  const createdAt = params.createdAt ?? new Date().toISOString()

  return {
    success: true,
    id: params.id,
    url: params.url,
    image_url: params.url,
    imageUrl: params.url,
    prompt: params.prompt,
    model: params.model,
    size,
    width: params.width,
    height: params.height,
    created_at: createdAt,
    credits_used: params.creditsUsed,
    creditsUsed: params.creditsUsed,
    credits_remaining: params.creditsRemaining,
    creditsRemaining: params.creditsRemaining,
    currency: params.currency,
    generation_time_ms: params.generationTimeMs,
    data: {
      id: params.id,
      url: params.url,
      imageUrl: params.url,
      prompt: params.prompt,
      model: params.model,
      size,
      width: params.width,
      height: params.height,
      creditsUsed: params.creditsUsed,
      created_at: createdAt,
    },
    usage: {
      credits_used: params.creditsUsed,
      credits_remaining: params.creditsRemaining,
      currency: params.currency,
    },
  }
}

export function enhancePromptFallback(
  prompt: string,
  style?: string
): { enhancedPrompt: string; suggestions: string[] } {
  const base = prompt.trim().replace(/[.]+$/, '')
  const styleKey = style?.trim().toLowerCase()
  const stylePhrase =
    styleKey && API_V1_STYLE_PROMPTS[styleKey]
      ? API_V1_STYLE_PROMPTS[styleKey]
      : styleKey && styleKey !== 'none'
        ? `${styleKey} aesthetic`
        : 'editorial photography, balanced natural lighting, crisp fine detail'

  const enhancedPrompt = `${base}, ${stylePhrase}, balanced rule-of-thirds composition, rich tonal depth, clean focal subject, high resolution`

  const suggestions = [
    `${base}, golden hour side lighting, shallow depth of field, warm color grading`,
    `${base}, minimalist studio backdrop, crisp architectural shadows, ultra sharp detail`,
    `${base}, dramatic wide-angle perspective, rich atmospheric textures, cinematic framing`,
  ]

  return { enhancedPrompt, suggestions }
}
