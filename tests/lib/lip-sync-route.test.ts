// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({
  auth: vi.fn(), limit: vi.fn(), increment: vi.fn(), rate: vi.fn(),
  find: vi.fn(), latest: vi.fn(), reserve: vi.fn(), attach: vi.fn(),
  finish: vi.fn(), fail: vi.fn(), unknown: vi.fn(), submit: vi.fn(), poll: vi.fn(),
}))
vi.mock('@/lib/developer-session', () => ({ getAuthenticatedDeveloper: mocks.auth }))
vi.mock('@/lib/security-utils', () => ({ checkRateLimit: mocks.rate }))
vi.mock('@/lib/rate-limit', () => ({ getVideoRateLimitInfo: mocks.limit, incrementVideoUsage: mocks.increment }))
vi.mock('@/lib/lip-sync-jobs', async () => ({
  ...await vi.importActual<typeof import('@/lib/lip-sync-jobs')>('@/lib/lip-sync-jobs'),
  findLipSyncJob: mocks.find, latestLipSyncJob: mocks.latest, reserveLipSyncJob: mocks.reserve,
  attachLipSyncProvider: mocks.attach, finishLipSyncJob: mocks.finish,
  failLipSyncJob: mocks.fail, markLipSyncUnknown: mocks.unknown,
}))
vi.mock('@/lib/lip-sync-provider', async () => ({
  ...await vi.importActual<typeof import('@/lib/lip-sync-provider')>('@/lib/lip-sync-provider'),
  submitLipSync: mocks.submit, pollLipSync: mocks.poll,
}))
import { GET, POST } from '@/app/api/generate/lip-sync/route'
import { LipSyncRejected } from '@/lib/lip-sync-provider'
const id = '20000000-0000-4000-8000-000000000001'
const job = { id, developer_id: 'owner', status: 'queued', cost: 10, provider_id: 'fal-123', result_url: null, error: null }
function wav(seconds = 1) {
  const dataLength = 8000 * 2 * seconds
  const buffer = Buffer.alloc(44 + dataLength)
  buffer.write('RIFF'); buffer.writeUInt32LE(36 + dataLength, 4); buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20); buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(8000, 24); buffer.writeUInt32LE(16000, 28)
  buffer.writeUInt16LE(2, 32); buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36); buffer.writeUInt32LE(dataLength, 40)
  return buffer
}
function form(seconds = 1) {
  const data = new FormData()
  data.set('id', id)
  data.set('consent', 'true')
  data.set('image', new Blob([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0])], { type: 'image/png' }), 'portrait.png')
  data.set('audio', new Blob([wav(seconds)], { type: 'audio/wav' }), 'speech.wav')
  return data
}
function post(data: FormData = form(), origin?: string) {
  return POST(new NextRequest('http://localhost/api/generate/lip-sync', {
    method: 'POST', body: data, headers: origin ? { origin } : {},
  }))
}
function get(query = '') { return GET(new NextRequest(`http://localhost/api/generate/lip-sync${query}`)) }
beforeEach(() => {
  vi.stubEnv('LIP_SYNC_FAL_KEY', 'test-only')
  mocks.auth.mockResolvedValue({ id: 'owner', credits: 100 })
  mocks.rate.mockReturnValue({ allowed: true })
  mocks.limit.mockResolvedValue({ remaining: 2, limit: 2 })
  mocks.find.mockResolvedValue(null)
  mocks.latest.mockResolvedValue(null)
  mocks.reserve.mockResolvedValue({ ...job, status: 'submitting' })
  mocks.submit.mockResolvedValue('fal-123')
})
afterEach(() => { vi.resetAllMocks(); vi.unstubAllEnvs() })

describe('authenticated, gated lip-sync route', () => {
  it('stays hidden and never calls auth/provider when not configured', async () => {
    vi.stubEnv('LIP_SYNC_FAL_KEY', '')
    expect(await (await get('?capabilities=1')).json()).toEqual({ configured: false })
    expect((await post()).status).toBe(503)
    expect(mocks.auth).not.toHaveBeenCalled()
    expect(mocks.submit).not.toHaveBeenCalled()
  })
  it('reports capabilities without exposing provider credentials', async () => {
    const data = await (await get('?capabilities=1')).json()
    expect(data).toEqual({ configured: true, credits: 10, maxSeconds: 30 })
    expect(JSON.stringify(data)).not.toContain('test-only')
  })
  it('requires authentication for submission and polling', async () => {
    mocks.auth.mockResolvedValue(null)
    expect((await post()).status).toBe(401)
    expect((await get(`?id=${id}`)).status).toBe(401)
    expect(mocks.reserve).not.toHaveBeenCalled()
  })
  it('rejects a cross-origin cookie request', async () => {
    expect((await post(form(), 'https://other.example')).status).toBe(403)
    expect(mocks.submit).not.toHaveBeenCalled()
  })
  it('validates actual audio duration instead of trusting browser metadata', async () => {
    const response = await post(form(31))
    expect(response.status).toBe(400)
    expect((await response.json()).error).toContain('1–30 second')
    expect(mocks.reserve).not.toHaveBeenCalled()
  })
  it('rejects missing consent, missing files and disguised unsupported media', async () => {
    const noConsent = form(); noConsent.delete('consent')
    expect((await post(noConsent)).status).toBe(400)
    const noAudio = form(); noAudio.delete('audio')
    expect((await post(noAudio)).status).toBe(400)
    const invalid = form(); invalid.set('image', new Blob(['<svg></svg>'], { type: 'image/png' }), 'fake.png')
    expect((await post(invalid)).status).toBe(400)
    expect(mocks.reserve).not.toHaveBeenCalled()
  })
  it('enforces upload size even without a Content-Length header', async () => {
    const data = form()
    data.set('audio', new Blob([new Uint8Array(4_200_000)]), 'too-big.wav')
    expect((await post(data)).status).toBe(400)
    expect(mocks.submit).not.toHaveBeenCalled()
  })
  it('reserves credits before submitting data URIs and returns an async job', async () => {
    const response = await post()
    expect(response.status).toBe(202)
    expect((await response.json()).job.status).toBe('queued')
    expect(mocks.submit).toHaveBeenCalledWith(expect.stringMatching(/^data:image\/png;base64,/), expect.stringMatching(/^data:audio\/wav;base64,/))
    expect(mocks.reserve.mock.invocationCallOrder[0]).toBeLessThan(mocks.submit.mock.invocationCallOrder[0])
    expect(mocks.attach).toHaveBeenCalledWith(id, 'fal-123')
    expect(mocks.increment).toHaveBeenCalledOnce()
  })
  it('returns an existing job on idempotent retry without another debit or provider call', async () => {
    mocks.find.mockResolvedValue(job)
    expect((await post()).status).toBe(200)
    expect(mocks.reserve).not.toHaveBeenCalled()
    expect(mocks.submit).not.toHaveBeenCalled()
  })
  it('enforces video quota and insufficient credits', async () => {
    mocks.limit.mockResolvedValueOnce({ remaining: 0, limit: 2 })
    expect((await post()).status).toBe(429)
    mocks.reserve.mockResolvedValue(null)
    expect((await post()).status).toBe(402)
    expect(mocks.submit).not.toHaveBeenCalled()
  })
  it('handles the durable one-active-job constraint without submitting twice', async () => {
    mocks.reserve.mockRejectedValue({ code: '23505' })
    expect((await post()).status).toBe(409)
    expect(mocks.submit).not.toHaveBeenCalled()
  })
  it('refunds a definitive rejection but retains an ambiguous submission for support', async () => {
    mocks.submit.mockRejectedValueOnce(new LipSyncRejected('No face found'))
    expect((await post()).status).toBe(422)
    expect(mocks.fail).toHaveBeenCalledWith(id, 'No face found')
    mocks.submit.mockRejectedValueOnce(new Error('network timeout'))
    expect((await post()).status).toBe(202)
    expect(mocks.unknown).toHaveBeenCalledWith(id)
    expect(mocks.fail).toHaveBeenCalledTimes(1)
  })
  it('never reveals another account’s job', async () => {
    expect((await get(`?id=${id}`)).status).toBe(404)
    expect(mocks.find).toHaveBeenCalledWith(id, 'owner')
    expect(mocks.poll).not.toHaveBeenCalled()
  })
  it('finishes a completed result and re-reads authoritative state', async () => {
    mocks.find.mockResolvedValueOnce(job).mockResolvedValueOnce({ ...job, status: 'completed', result_url: 'https://v3.fal.media/result.mp4' })
    mocks.poll.mockResolvedValue({ status: 'completed', url: 'https://v3.fal.media/result.mp4' })
    const data = await (await get(`?id=${id}`)).json()
    expect(data.job.status).toBe('completed')
    expect(data.job.url).toBe('https://v3.fal.media/result.mp4')
    expect(data.job.provider_id).toBeUndefined()
    expect(mocks.finish).toHaveBeenCalledOnce()
  })
  it('keeps polling failures retryable, without refunding or submitting again', async () => {
    mocks.find.mockResolvedValue(job)
    mocks.poll.mockRejectedValue(new Error('temporary outage'))
    const data = await (await get(`?id=${id}`)).json()
    expect(data.job.status).toBe('queued')
    expect(data.warning).toContain('temporarily')
    expect(mocks.fail).not.toHaveBeenCalled()
    expect(mocks.submit).not.toHaveBeenCalled()
  })
  it('refunds a confirmed asynchronous provider failure, but not on every poll', async () => {
    mocks.find.mockResolvedValueOnce(job).mockResolvedValueOnce({ ...job, status: 'failed', error: 'No face' })
    mocks.poll.mockRejectedValue(new LipSyncRejected('No face'))
    const data = await (await get(`?id=${id}`)).json()
    expect(data.job.status).toBe('failed')
    expect(mocks.fail).toHaveBeenCalledWith(id, 'No face')
  })
  it('turns an interrupted submission into an explicit support state, without retrying or refunding', async () => {
    mocks.find.mockResolvedValueOnce({ ...job, status: 'submitting', provider_id: null, created_at: new Date(Date.now() - 180_000).toISOString() })
      .mockResolvedValueOnce({ ...job, status: 'unknown', provider_id: null })
    expect((await (await get(`?id=${id}`)).json()).job.status).toBe('unknown')
    expect(mocks.unknown).toHaveBeenCalledWith(id)
    expect(mocks.submit).not.toHaveBeenCalled()
    expect(mocks.fail).not.toHaveBeenCalled()
  })
})
