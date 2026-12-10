import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DeveloperActivityCard } from '@/components/pictura/developer-activity-card'
import { CreateApiKeyModal } from '@/components/pictura/create-api-key-modal'

vi.mock('next/link', () => ({ default: ({ children, href, ...props }: React.PropsWithChildren<{ href: string }>) => <a href={href} {...props}>{children}</a> }))

const analytics = {
  overview: { total_requests: 17, total_credits_used: 8, avg_generation_time: 1300, success_rate: 82.35 },
  daily_usage: [{ date: '2026-12-07', requests: 17, credits: 8 }],
  recent_requests: [{ endpoint: '/v1/images/generations', status: 'success', credits_used: 2, generation_time_ms: 1300, created_at: '2026-12-07T12:00:00Z' }],
}
let root: Root
let container: HTMLDivElement
const fetchMock = vi.fn()
async function render(component: React.ReactNode) {
  await act(async () => root.render(component))
}
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  localStorage.clear()
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

describe('real developer activity', () => {
  it('renders exact analytics without fabricated cache or request splits, and preserves auth on range changes', async () => {
    localStorage.setItem('pictura_session', 'fixture-session')
    fetchMock.mockResolvedValue({ ok: true, json: async () => analytics })
    await render(<DeveloperActivityCard />)
    expect(container.textContent).toContain('82.3%')
    expect(container.textContent).toContain('/v1/images/generations')
    expect(container.textContent).not.toMatch(/cache|Text-to-Image|Edits & Audio/i)
    expect(fetchMock).toHaveBeenCalledWith('/api/developers/analytics?range=7d', expect.objectContaining({ credentials: 'include', headers: { Authorization: 'Bearer fixture-session' } }))
    await act(async () => {
      const select = container.querySelector('select')!
      select.value = '30d'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(fetchMock).toHaveBeenLastCalledWith('/api/developers/analytics?range=30d', expect.objectContaining({ signal: expect.any(AbortSignal) }))
  })
  it('shows an unavailable state and retries instead of substituting fake zeros', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ ok: true, json: async () => analytics })
    await render(<DeveloperActivityCard />)
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Activity is unavailable')
    await act(async () => container.querySelector('button')!.click())
    expect(container.textContent).toContain('82.3%')
  })
  it('shows honest empty states and no success rate for an empty range', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ overview: { total_requests: 0, total_credits_used: 0, avg_generation_time: 0, success_rate: 0 }, daily_usage: [], recent_requests: [] }) })
    await render(<DeveloperActivityCard />)
    expect(container.textContent).toContain('No requests in this range')
    expect(container.textContent).toContain('No recorded requests yet')
    expect(container.textContent).not.toContain('0.0%')
  })
})

describe('API key form', () => {
  const props = {
    open: true, onOpenChange: vi.fn(), form: { name: '' }, onFormChange: vi.fn(), creating: false,
    newlyCreatedKey: null, copiedKey: false, onCopyKey: vi.fn(), onSubmit: vi.fn(), onDone: vi.fn(),
  }
  it('offers only the name supported by the API and submits through the existing callback', async () => {
    await render(<CreateApiKeyModal {...props} />)
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.querySelectorAll('input')).toHaveLength(1)
    expect(dialog.textContent).not.toMatch(/Permissions|Expiration|Service account/)
    expect(dialog.querySelector('input')?.maxLength).toBe(80)
    await act(async () => dialog.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
    expect(props.onSubmit).toHaveBeenCalled()
  })
  it('shows the one-time secret and copies through the existing callback', async () => {
    await render(<CreateApiKeyModal {...props} newlyCreatedKey="pic_fixture_not_a_real_secret" />)
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain('will not be shown again')
    expect(dialog.querySelector('textarea')?.value).toBe('pic_fixture_not_a_real_secret')
    expect(dialog.querySelector('textarea')?.readOnly).toBe(true)
    await act(async () => (dialog.querySelector('[aria-label="Copy secret key"]') as HTMLButtonElement).click())
    expect(props.onCopyKey).toHaveBeenCalledWith('pic_fixture_not_a_real_secret')
  })
})
