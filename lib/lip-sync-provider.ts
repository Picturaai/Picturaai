import { LIP_SYNC_MODEL } from '@/lib/lip-sync-config'

const QUEUE = 'https://queue.fal.run'
const APP = 'fal-ai/kling-video'
const ID = /^[a-zA-Z0-9_-]{1,128}$/

export function lipSyncConfigured() {
  // Dedicated opt-in: an existing FAL_KEY must NOT expose unfinished controls.
  return Boolean(process.env.LIP_SYNC_FAL_KEY?.trim())
}

export class LipSyncRejected extends Error {}

function headers() {
  const key = process.env.LIP_SYNC_FAL_KEY?.trim()
  if (!key) throw new Error('Lip sync is not configured')
  return { Authorization: `Key ${key}`, 'Content-Type': 'application/json' }
}

async function call(url: string, init: RequestInit = {}, submitting = false) {
  const response = await fetch(url, {
    ...init, headers: headers(), cache: 'no-store', redirect: 'error',
    signal: AbortSignal.timeout(25_000),
  })
  // An explicit client rejection means no billable job was accepted.
  if ((submitting && response.status >= 400 && response.status < 500 && response.status !== 408) ||
      (!submitting && response.status === 422)) {
    throw new LipSyncRejected('The lip-sync provider rejected this clip. Try a clear portrait and clean speech.')
  }
  if (!response.ok) throw new Error('The lip-sync provider is temporarily unavailable.')
  return response
}

export async function submitLipSync(image: string, audio: string) {
  const response = await call(`${QUEUE}/${LIP_SYNC_MODEL}`, {
    method: 'POST',
    body: JSON.stringify({ image_url: image, audio_url: audio, enable_safety_checker: true }),
  }, true)
  const data = await response.json()
  if (typeof data.request_id !== 'string' || !ID.test(data.request_id)) {
    throw new Error('The provider did not return a valid request ID.')
  }
  return data.request_id as string
}

export async function pollLipSync(requestId: string): Promise<
  { status: 'queued' | 'processing' } | { status: 'completed'; url: string }
> {
  if (!ID.test(requestId)) throw new Error('Invalid provider request ID')
  // fal's poll URLs use owner/app, NOT the full model endpoint path.
  // Build the documented canonical URL rather than trusting upstream URLs.
  const resultUrl = `${QUEUE}/${APP}/requests/${encodeURIComponent(requestId)}`
  const response = await call(`${resultUrl}/status`)
  const data = await response.json()
  if (data.status === 'IN_QUEUE') return { status: 'queued' }
  if (data.status === 'IN_PROGRESS') return { status: 'processing' }
  if (data.status !== 'COMPLETED') throw new Error('Unrecognized provider status')
  // Failed and cancelled fal jobs also report COMPLETED; result is authoritative.
  const result = await call(resultUrl)
  const output = await result.json()
  if (output.error || !output.video?.url) {
    throw new LipSyncRejected('The provider could not animate this portrait. Try another image or audio clip.')
  }
  const url = new URL(output.video.url)
  if (url.protocol !== 'https:' || !/(^|\.)fal\.media$/.test(url.hostname)) {
    throw new Error('The provider returned an unexpected video location.')
  }
  return { status: 'completed', url: url.href }
}
