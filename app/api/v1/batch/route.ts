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
  applyStyleToPrompt,
  getModelCreditCost,
  getModelUsdCost,
  parseImageDimensions,
  parseJsonBody,
  validateBatchPrompts,
} from '@/lib/api-v1-utils'
import { generateWithPicturaEngine } from '@/lib/image-generation-engine'
import { persistImageUrl } from '@/lib/image-data'
import { sql } from '@/lib/db'

export async function OPTIONS() {
  return apiV1OptionsResponse()
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateApiKey(request)
    if (!auth.ok) return auth.response

    const parsedBody = await parseJsonBody(request)
    if (!parsedBody.ok) return parsedBody.response

    const { developerId, tier, currency } = auth.context
    const {
      prompts,
      model = 'pi-1.5-turbo',
      style,
      style_preset,
      size,
      width,
      height,
    } = parsedBody.data

    const maxBatchSize = tier === 'enterprise' ? 50 : tier === 'pro' ? 20 : 10
    const validatedPrompts = validateBatchPrompts(prompts, maxBatchSize)
    if (!validatedPrompts.ok) {
      return apiV1Error(validatedPrompts.error, 400, 'invalid_prompts')
    }

    const dims = parseImageDimensions({ size, width, height })
    if (!dims.ok) {
      return apiV1Error(dims.error, 400, 'invalid_dimensions')
    }

    const resolvedModel = typeof model === 'string' && model.trim() ? model.trim() : 'pi-1.5-turbo'
    const resolvedStyle =
      typeof style === 'string'
        ? style
        : typeof style_preset === 'string'
          ? style_preset
          : null

    const estimatedCost = getModelCreditCost(resolvedModel, currency, validatedPrompts.prompts.length)
    const noCredits = insufficientCredits(auth.context, estimatedCost, true)
    if (noCredits) return noCredits

    const batchResult = await sql`
      INSERT INTO batch_jobs (developer_id, total_images, prompts, model, style_preset, width, height, status)
      VALUES (
        ${developerId},
        ${validatedPrompts.prompts.length},
        ${JSON.stringify(validatedPrompts.prompts)},
        ${resolvedModel},
        ${resolvedStyle},
        ${dims.width},
        ${dims.height},
        'pending'
      )
      RETURNING id
    `

    const batchId = batchResult[0].id

    // Process batch job asynchronously in-process using the shared engine
    void processBatchJob(
      batchId,
      developerId,
      currency,
      validatedPrompts.prompts,
      resolvedModel,
      resolvedStyle,
      dims.width,
      dims.height
    )

    return apiV1Json({
      success: true,
      batch_id: batchId,
      jobId: String(batchId),
      status: 'pending',
      total_images: validatedPrompts.prompts.length,
      estimated_time_seconds: validatedPrompts.prompts.length * 5,
      status_url: `/api/v1/batch/${batchId}`,
      data: {
        jobId: String(batchId),
        batch_id: batchId,
        status: 'pending',
        total_images: validatedPrompts.prompts.length,
        status_url: `/api/v1/batch/${batchId}`,
        images: [],
      },
    })
  } catch (error) {
    console.error('[Pictura API v1] Batch error:', error)
    return apiV1Error('Internal server error', 500, 'internal_error')
  }
}

async function processBatchJob(
  batchId: number | string,
  developerId: string,
  currency: string,
  prompts: string[],
  model: string,
  stylePreset: string | null,
  width: number,
  height: number
) {
  const startTime = Date.now()
  try {
    await sql`UPDATE batch_jobs SET status = 'processing', started_at = NOW() WHERE id = ${batchId}`

    const results: { prompt: string; url?: string; error?: string }[] = []
    let completedCount = 0
    let failedCount = 0

    for (const prompt of prompts) {
      try {
        const finalPrompt = applyStyleToPrompt(prompt, stylePreset)
        const generated = await generateWithPicturaEngine(finalPrompt, width, height, model)
        const finalUrl = await persistImageUrl(generated.url, 'pictura/batch').catch(
          () => generated.url
        )
        results.push({ prompt, url: finalUrl })
        completedCount++
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Generation failed'
        results.push({ prompt, error: message })
        failedCount++
      }

      await sql`
        UPDATE batch_jobs
        SET completed_images = ${completedCount},
            failed_images = ${failedCount},
            results = ${JSON.stringify(results)}
        WHERE id = ${batchId}
      `
    }

    const totalCost = completedCount > 0 ? getModelCreditCost(model, currency, completedCount) : 0
    if (totalCost > 0) {
      await recordApiUsage({
        developerId,
        endpoint: '/v1/batch',
        model,
        creditsUsed: totalCost,
        usdEquivalent: getModelUsdCost(model, completedCount),
        generationTimeMs: Date.now() - startTime,
        requestData: { batchId, completedCount, failedCount, model },
        description: `Batch generation (${model}, ${completedCount} images)`,
      })
    }

    const finalStatus = completedCount === 0 && failedCount > 0 ? 'failed' : 'completed'
    await sql`
      UPDATE batch_jobs
      SET status = ${finalStatus}, completed_at = NOW(), credits_used = ${totalCost}
      WHERE id = ${batchId}
    `
  } catch (error) {
    console.error('[Pictura API v1] Batch processing error:', error)
    await sql`
      UPDATE batch_jobs
      SET status = 'failed', error_message = ${String(error)}
      WHERE id = ${batchId}
    `.catch(() => {})
  }
}

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateApiKey(request)
    if (!auth.ok) return auth.response

    const jobs = await sql`
      SELECT id, status, total_images, completed_images, failed_images, model,
             credits_used, created_at, started_at, completed_at
      FROM batch_jobs
      WHERE developer_id = ${auth.context.developerId}
      ORDER BY created_at DESC
      LIMIT 20
    `

    return apiV1Json({ success: true, jobs, data: { jobs } })
  } catch (error) {
    console.error('[Pictura API v1] Batch list error:', error)
    return apiV1Error('Internal server error', 500, 'internal_error')
  }
}
