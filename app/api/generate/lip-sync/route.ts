import { NextRequest, NextResponse } from 'next/server'
import { parseBuffer } from 'music-metadata'
import { getAuthenticatedDeveloper } from '@/lib/developer-session'
import { checkRateLimit } from '@/lib/security-utils'
import { getVideoRateLimitInfo, incrementVideoUsage } from '@/lib/rate-limit'
import {
  lipSyncConfigured, submitLipSync, pollLipSync, LipSyncRejected,
} from '@/lib/lip-sync-provider'
import {
  findLipSyncJob, latestLipSyncJob, reserveLipSyncJob, attachLipSyncProvider,
  finishLipSyncJob, failLipSyncJob, markLipSyncUnknown, publicLipSyncJob,
} from '@/lib/lip-sync-jobs'
import { LIP_SYNC_CREDIT_COST, LIP_SYNC_MAX_BYTES, LIP_SYNC_MAX_SECONDS } from '@/lib/lip-sync-config'

export const runtime = 'nodejs'
export const maxDuration = 60
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function GET(request: NextRequest) {
  // The server is the source of truth. No key or provider details leave it.
  if (!lipSyncConfigured()) return json({ configured: false })
  try {
    const developer = await getAuthenticatedDeveloper(request)
    if (!developer) return json({ error: 'Sign in to use lip sync.' }, 401)
    if (request.nextUrl.searchParams.has('capabilities')) {
      return json({ configured: true, credits: LIP_SYNC_CREDIT_COST, maxSeconds: LIP_SYNC_MAX_SECONDS })
    }
    if (!checkRateLimit(`lip-sync-poll:${developer.id}`, 90, 60_000).allowed) {
      return json({ error: 'Too many status checks. Try again shortly.' }, 429)
    }
    const id = request.nextUrl.searchParams.get('id')
    if (id && !UUID.test(id)) return json({ error: 'Invalid job ID.' }, 400)
    let job = id ? await findLipSyncJob(id, developer.id) : await latestLipSyncJob(developer.id)
    if (!job) return id ? json({ error: 'Job not found.' }, 404) : json({ job: null })
    if (job.status === 'submitting' && job.created_at && Date.now() - new Date(job.created_at).getTime() > 120_000) {
      // Recover an interrupted serverless invocation without ever resubmitting.
      await markLipSyncUnknown(job.id)
      job = (await findLipSyncJob(job.id, developer.id))!
    }
    if (job.provider_id && (job.status === 'queued' || job.status === 'processing')) {
      try {
        const result = await pollLipSync(job.provider_id)
        if (result.status === 'completed') {
          await finishLipSyncJob(job.id, result.url)
          job = (await findLipSyncJob(job.id, developer.id))!
        } else {
          // Queue progress need not write to the database on every poll.
          job = { ...job, status: result.status }
        }
      } catch (error) {
        if (error instanceof LipSyncRejected) {
          await failLipSyncJob(job.id, error.message)
          job = (await findLipSyncJob(job.id, developer.id))!
        } else {
          // A temporary polling failure is NOT a failed generation or a refund.
          return json({ job: publicLipSyncJob(job), warning: 'Status is temporarily unavailable. Your job is saved; check again shortly.' })
        }
      }
    }
    return json({ job: publicLipSyncJob(job) })
  } catch (error) {
    console.error('Lip sync status error', error)
    return json({ error: 'Unable to check lip sync right now. Your job is saved.' }, 503)
  }
}

async function boundedForm(request: NextRequest) {
  // Do not rely on Content-Length: enforce the limit while reading as well.
  const reader = request.body?.getReader()
  if (!reader) throw new Error('Attach a portrait and audio clip.')
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > LIP_SYNC_MAX_BYTES + 100_000) {
      await reader.cancel()
      throw new Error('Portrait and audio must be under 4 MB combined.')
    }
    chunks.push(value)
  }
  return new Response(Buffer.concat(chunks), {
    headers: { 'Content-Type': request.headers.get('content-type') || '' },
  }).formData()
}

async function validateFiles(form: FormData) {
  const image = form.get('image')
  const audio = form.get('audio')
  // FormData File objects may come from a different runtime realm.
  if (!image || typeof image === 'string' || !audio || typeof audio === 'string') {
    throw new Error('Attach one portrait and one MP3 or WAV audio clip.')
  }
  if (!image.size || !audio.size || image.size + audio.size > LIP_SYNC_MAX_BYTES) {
    throw new Error('Portrait and audio must be under 4 MB combined.')
  }
  const imageBytes = Buffer.from(await image.arrayBuffer())
  const audioBytes = Buffer.from(await audio.arrayBuffer())
  const imageType = imageBytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
    ? 'image/jpeg'
    : imageBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      ? 'image/png'
      : imageBytes.toString('ascii', 0, 4) === 'RIFF' && imageBytes.toString('ascii', 8, 12) === 'WEBP'
        ? 'image/webp' : null
  if (!imageType) throw new Error('Use a JPG, PNG or WebP portrait.')
  let metadata
  try { metadata = await parseBuffer(audioBytes, undefined, { duration: true, skipCovers: true }) }
  catch { throw new Error('This audio could not be read. Use a valid MP3 or WAV file.') }
  const duration = metadata.format.duration
  const container = metadata.format.container || ''
  if (!/^(MPEG|WAVE)$/.test(container) || !duration || !Number.isFinite(duration) || duration < 1 || duration > LIP_SYNC_MAX_SECONDS) {
    throw new Error(`Use a 1–${LIP_SYNC_MAX_SECONDS} second MP3 or WAV speech clip.`)
  }
  if (form.get('consent') !== 'true') {
    throw new Error('Confirm you have permission to animate this face and use this voice.')
  }
  return {
    image: `data:${imageType};base64,${imageBytes.toString('base64')}`,
    audio: `data:${container === 'WAVE' ? 'audio/wav' : 'audio/mpeg'};base64,${audioBytes.toString('base64')}`,
  }
}

export async function POST(request: NextRequest) {
  if (!lipSyncConfigured()) return json({ error: 'Lip sync is not available yet.' }, 503)
  try {
    const origin = request.headers.get('origin')
    if (origin && origin !== request.nextUrl.origin) return json({ error: 'Invalid request origin.' }, 403)
    const developer = await getAuthenticatedDeveloper(request)
    if (!developer) return json({ error: 'Sign in to use lip sync.' }, 401)
    let form: FormData
    try { form = await boundedForm(request) }
    catch (error) { return json({ error: error instanceof Error ? error.message : 'Invalid upload.' }, 400) }
    const id = String(form.get('id') || '')
    if (!UUID.test(id)) return json({ error: 'Invalid job ID.' }, 400)
    const existing = await findLipSyncJob(id, developer.id)
    if (existing) return json({ job: publicLipSyncJob(existing) })
    if (!checkRateLimit(`lip-sync-submit:${developer.id}`, 5, 10 * 60_000).allowed) {
      return json({ error: 'Too many attempts. Please wait before submitting again.' }, 429)
    }
    let inputs
    try { inputs = await validateFiles(form) }
    catch (error) { return json({ error: error instanceof Error ? error.message : 'Invalid files.' }, 400) }
    const limit = await getVideoRateLimitInfo(`lip-sync:${developer.id}`)
    if (limit.remaining <= 0) return json({ error: `Daily video limit reached (${limit.limit}/day).` }, 429)
    let job
    try { job = await reserveLipSyncJob(id, developer.id) }
    catch (error) {
      if ((error as { code?: string }).code !== '23505') throw error
      // A retry racing another request or an already-active account job.
      const duplicate = await findLipSyncJob(id, developer.id)
      return duplicate
        ? json({ job: publicLipSyncJob(duplicate) })
        : json({ error: 'You already have an active lip-sync job. Check its status first.' }, 409)
    }
    if (!job) return json({ error: 'Not enough credits for this clip.' }, 402)
    try {
      const providerId = await submitLipSync(inputs.image, inputs.audio)
      await attachLipSyncProvider(id, providerId)
      await incrementVideoUsage(`lip-sync:${developer.id}`)
      return json({ job: { id, status: 'queued', credits: Number(job.cost) } }, 202)
    } catch (error) {
      if (error instanceof LipSyncRejected) {
        await failLipSyncJob(id, error.message)
        return json({ job: { id, status: 'failed', credits: Number(job.cost), error: `${error.message} Credits returned.` } }, 422)
      }
      // A network timeout may have accepted the paid request: never blindly
      // retry or refund an ambiguous submission (which would enable free jobs).
      await markLipSyncUnknown(id)
      return json({ job: {
        id, status: 'unknown', credits: Number(job.cost),
        error: 'Submission could not be confirmed. Do not submit again; contact support with this job ID.',
      } }, 202)
    }
  } catch (error) {
    console.error('Lip sync submission error', error)
    return json({ error: 'Unable to start lip sync right now. Check the saved job before trying again.' }, 503)
  }
}
