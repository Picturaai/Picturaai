import { NextRequest } from 'next/server'
import { authenticateApiKey } from '@/lib/api-key-auth'
import {
  apiV1Error,
  apiV1Json,
  apiV1OptionsResponse,
} from '@/lib/api-v1-utils'
import { sql } from '@/lib/db'

export async function OPTIONS() {
  return apiV1OptionsResponse()
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateApiKey(request)
    if (!auth.ok) return auth.response

    const { id } = await context.params
    if (!id || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
      return apiV1Error('Invalid batch job ID', 400, 'invalid_batch_id')
    }

    const rows = await sql`
      SELECT id, status, total_images, completed_images, failed_images,
             model, style_preset, width, height, results, credits_used,
             error_message, created_at, started_at, completed_at
      FROM batch_jobs
      WHERE id::text = ${id}
        AND developer_id = ${auth.context.developerId}
      LIMIT 1
    `

    if (rows.length === 0) {
      return apiV1Error('Batch job not found', 404, 'not_found')
    }

    const job = rows[0]
    const parsedResults =
      typeof job.results === 'string'
        ? (() => {
            try {
              return JSON.parse(job.results)
            } catch {
              return []
            }
          })()
        : Array.isArray(job.results)
          ? job.results
          : []

    return apiV1Json({
      success: true,
      batch_id: job.id,
      jobId: String(job.id),
      status: job.status,
      total_images: job.total_images,
      completed_images: job.completed_images ?? 0,
      failed_images: job.failed_images ?? 0,
      model: job.model,
      width: job.width,
      height: job.height,
      credits_used: Number(job.credits_used) || 0,
      images: parsedResults,
      results: parsedResults,
      error_message: job.error_message ?? null,
      created_at: job.created_at,
      started_at: job.started_at,
      completed_at: job.completed_at,
      data: {
        jobId: String(job.id),
        status: job.status,
        total_images: job.total_images,
        completed_images: job.completed_images ?? 0,
        failed_images: job.failed_images ?? 0,
        images: parsedResults,
      },
    })
  } catch (error) {
    console.error('[Pictura API v1] Batch status error:', error)
    return apiV1Error('Internal server error', 500, 'internal_error')
  }
}
