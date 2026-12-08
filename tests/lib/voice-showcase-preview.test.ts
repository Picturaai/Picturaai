// @vitest-environment node
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { VOICE_SHOWCASE_PRESETS } from '@/lib/voice-showcase-presets'

vi.mock('@/lib/security-utils', () => ({
  checkRateLimit: () => ({ allowed: true }),
  getClientIp: () => '127.0.0.1',
}))

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('FISH_AUDIO_API_KEY', 'test-only-key')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

async function preview(preset = 'customer-support') {
  const { GET } = await import('@/app/api/voice/showcase-preview/route')
  return GET(new NextRequest(`http://localhost/api/voice/showcase-preview?preset=${preset}`))
}

describe('reference-preserving showcase synthesis', () => {
  it('rejects unknown IDs without contacting Fish', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    expect((await preview('unknown')).status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('tries other models and minimal bodies, never a generic voice, then fails clearly', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => new Response('{}', { status: 422 }))
    vi.stubGlobal('fetch', fetchMock)
    expect((await preview()).status).toBe(422)
    expect(fetchMock.mock.calls.length).toBeGreaterThan(2)
    for (const [, init] of fetchMock.mock.calls) {
      expect(JSON.parse(init.body).reference_id).toBe(VOICE_SHOWCASE_PRESETS[0].referenceId)
      expect(init.signal).toBeDefined()
    }
  })

  it('preserves the reference after a network timeout and through a successful model fallback', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3]), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await preview('narrator')
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('audio/mpeg')
    for (const [, init] of fetchMock.mock.calls) {
      expect(JSON.parse(init.body).reference_id).toBe(VOICE_SHOWCASE_PRESETS[1].referenceId)
    }
    expect((await preview('narrator')).headers.get('X-Voice-Cache')).toBe('hit')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('stops immediately when credentials are rejected', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 401 }))
    vi.stubGlobal('fetch', fetchMock)
    expect((await preview()).status).toBe(401)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
