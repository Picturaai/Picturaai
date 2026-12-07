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
  enhancePromptFallback,
  getUtilityCreditCost,
  getUtilityUsdCost,
  parseJsonBody,
} from '@/lib/api-v1-utils'
import { chatCompletion, type ChatProvider } from '@/lib/llm'
import { firstSuccessful } from '@/lib/provider-fallback'

const MISTRAL_SYSTEM_PROMPT = `You are an expert at enhancing image generation prompts. Expand a simple prompt into a detailed, high-quality prompt that produces rich images.

Rules:
- Keep the original intent and subject
- Add specific details about lighting, composition, style, and lens/craft quality
- If a style is specified, incorporate it naturally
- Keep the enhanced prompt under 180 words
- Return ONLY the enhanced prompt, no explanations`

const OPENAI_SYSTEM_PROMPT = `You are an expert at enhancing image generation prompts. Expand simple prompts with specific lighting, composition, style, and visual quality under 180 words. Return ONLY the enhanced prompt.`

const GROQ_SYSTEM_PROMPT = `You are an expert at enhancing image generation prompts. Expand simple prompts with lighting, composition, and style details under 180 words. Return ONLY the enhanced prompt.`

type EnhanceProvider = {
  provider: ChatProvider
  model: string
  systemPrompt: string
  userPrompt: (prompt: string, style?: string) => string
}

const ENHANCE_PROVIDERS: EnhanceProvider[] = [
  {
    provider: 'mistral',
    model: 'mistral-small-latest',
    systemPrompt: MISTRAL_SYSTEM_PROMPT,
    userPrompt: (prompt, style) =>
      style
        ? `Enhance this prompt for ${style} style: "${prompt}"`
        : `Enhance this prompt: "${prompt}"`,
  },
  {
    provider: 'groq',
    model: 'llama-3.1-8b-instant',
    systemPrompt: GROQ_SYSTEM_PROMPT,
    userPrompt: (prompt, style) =>
      style ? `Enhance for ${style} style: "${prompt}"` : `Enhance: "${prompt}"`,
  },
  {
    provider: 'openai',
    model: 'gpt-4o-mini',
    systemPrompt: OPENAI_SYSTEM_PROMPT,
    userPrompt: (prompt, style) =>
      style
        ? `Enhance this prompt for ${style} style: "${prompt}"`
        : `Enhance this prompt: "${prompt}"`,
  },
]

export async function OPTIONS() {
  return apiV1OptionsResponse()
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateApiKey(request)
    if (!auth.ok) return auth.response

    const parsedBody = await parseJsonBody(request)
    if (!parsedBody.ok) return parsedBody.response

    const { prompt, style } = parsedBody.data
    if (typeof prompt !== 'string' || prompt.trim().length === 0) {
      return apiV1Error('prompt is required and must be a non-empty string', 400, 'missing_prompt')
    }

    const trimmedPrompt = prompt.trim()
    if (trimmedPrompt.length > 2000) {
      return apiV1Error('prompt must be 2000 characters or fewer', 400, 'prompt_too_long')
    }

    const resolvedStyle = typeof style === 'string' && style.trim() ? style.trim() : undefined

    const creditCost = getUtilityCreditCost('enhance-prompt', auth.context.currency, 1)
    const noCredits = insufficientCredits(auth.context, creditCost, true)
    if (noCredits) return noCredits

    const startTime = Date.now()
    const llmEnhanced = await firstSuccessful(
      ENHANCE_PROVIDERS.map((config) => () =>
        chatCompletion(config.provider, {
          model: config.model,
          systemPrompt: config.systemPrompt,
          userPrompt: config.userPrompt(trimmedPrompt, resolvedStyle),
        })
      ),
      'Prompt enhancement'
    )

    const fallback = enhancePromptFallback(trimmedPrompt, resolvedStyle)
    const enhancedPrompt = llmEnhanced || fallback.enhancedPrompt
    const suggestions = fallback.suggestions
    const generationTimeMs = Date.now() - startTime

    const creditsRemaining = await recordApiUsage({
      developerId: auth.context.developerId,
      endpoint: '/v1/enhance-prompt',
      model: 'prompt-enhancer',
      creditsUsed: creditCost,
      usdEquivalent: getUtilityUsdCost('enhance-prompt', 1),
      generationTimeMs,
      promptLength: trimmedPrompt.length,
      description: `Enhance prompt: ${trimmedPrompt.slice(0, 50)}`,
    })

    return apiV1Json({
      success: true,
      original_prompt: trimmedPrompt,
      enhanced_prompt: enhancedPrompt,
      enhancedPrompt,
      suggestions,
      style: resolvedStyle || null,
      credits_used: creditCost,
      credits_remaining: creditsRemaining,
      currency: auth.context.currency,
      generation_time_ms: generationTimeMs,
      data: {
        originalPrompt: trimmedPrompt,
        enhancedPrompt,
        suggestions,
        style: resolvedStyle || null,
        creditsUsed: creditCost,
      },
    })
  } catch (error) {
    console.error('[Pictura API v1] Prompt enhancement error:', error)
    return apiV1Error('Internal server error', 500, 'internal_error')
  }
}
