// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lipSyncConfigured, submitLipSync, pollLipSync, LipSyncRejected } from '@/lib/lip-sync-provider'

const fetchMock = vi.fn()
beforeEach(() => { vi.stubGlobal('fetch', fetchMock); vi.stubEnv('LIP_SYNC_FAL_KEY', 'test-key') })
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetAllMocks() })
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status })

describe('fal lip sync contract', () => {
  it('requires the dedicated opt-in key, not an existing FAL_KEY', () => {
    vi.stubEnv('LIP_SYNC_FAL_KEY', '')
    vi.stubEnv('FAL_KEY', 'already-used-for-images')
    expect(lipSyncConfigured()).toBe(false)
    vi.stubEnv('LIP_SYNC_FAL_KEY', ' ')
    expect(lipSyncConfigured()).toBe(false)
  })
  it('submits the documented portrait/audio fields with safety checks', async () => {
    fetchMock.mockResolvedValue(reply({ request_id: 'test-request' }))
    expect(await submitLipSync('data:image/png;base64,AA==', 'data:audio/wav;base64,AA==')).toBe('test-request')
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://queue.fal.run/fal-ai/kling-video/ai-avatar/v2/standard')
    expect(init.headers.Authorization).toBe('Key test-key')
    expect(JSON.parse(init.body)).toEqual({
      image_url: 'data:image/png;base64,AA==', audio_url: 'data:audio/wav;base64,AA==', enable_safety_checker: true,
    })
    expect(init.redirect).toBe('error')
  })
  it.each([['IN_QUEUE', 'queued'], ['IN_PROGRESS', 'processing']])('maps %s to truthful progress', async (status, expected) => {
    fetchMock.mockResolvedValue(reply({ status }))
    expect(await pollLipSync('abc-123')).toEqual({ status: expected })
    expect(fetchMock.mock.calls[0][0]).toBe('https://queue.fal.run/fal-ai/kling-video/requests/abc-123/status')
  })
  it('fetches the result after COMPLETED using owner/app, not model subpath', async () => {
    fetchMock.mockResolvedValueOnce(reply({ status: 'COMPLETED' }))
      .mockResolvedValueOnce(reply({ video: { url: 'https://v3.fal.media/files/result.mp4' }, duration: 12 }))
    expect(await pollLipSync('abc')).toEqual({ status: 'completed', url: 'https://v3.fal.media/files/result.mp4' })
    expect(fetchMock.mock.calls[1][0]).toBe('https://queue.fal.run/fal-ai/kling-video/requests/abc')
  })
  it('does not treat COMPLETED as success when the result failed', async () => {
    fetchMock.mockResolvedValueOnce(reply({ status: 'COMPLETED' }))
      .mockResolvedValueOnce(reply({ detail: 'No face found' }, 422))
    await expect(pollLipSync('abc')).rejects.toBeInstanceOf(LipSyncRejected)
  })
  it.each([401, 429, 500])('does not refund a running job on polling HTTP %s', async status => {
    fetchMock.mockResolvedValue(reply({}, status))
    const error = await pollLipSync('abc').catch(error => error)
    expect(error).toBeInstanceOf(Error)
    expect(error).not.toBeInstanceOf(LipSyncRejected)
  })
  it('distinguishes a definitive submission rejection from an ambiguous transport failure', async () => {
    fetchMock.mockResolvedValueOnce(reply({}, 422))
    await expect(submitLipSync('i', 'a')).rejects.toBeInstanceOf(LipSyncRejected)
    fetchMock.mockRejectedValueOnce(new Error('connection closed'))
    const error = await submitLipSync('i', 'a').catch(error => error)
    expect(error).not.toBeInstanceOf(LipSyncRejected)
  })
  it('rejects upstream URLs that could exfiltrate credentials or fetch private hosts', async () => {
    await expect(pollLipSync('../other-app')).rejects.toThrow('Invalid provider request')
    expect(fetchMock).not.toHaveBeenCalled()
    fetchMock.mockResolvedValueOnce(reply({ status: 'COMPLETED' }))
      .mockResolvedValueOnce(reply({ video: { url: 'http://127.0.0.1/private.mp4' } }))
    await expect(pollLipSync('abc')).rejects.toThrow('unexpected video location')
  })
})
