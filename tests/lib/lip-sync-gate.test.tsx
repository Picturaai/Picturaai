import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('@/components/pictura/voice-lip-sync-studio', () => ({
  VoiceLipSyncStudio: ({ audioHistory, credits, onBack }: any) =>
    <div data-testid="lip-sync-flow">{audioHistory.length} clips · {credits} credits<button onClick={onBack}>Back</button></div>,
}))
import { VoiceImageVideoStudio } from '@/components/pictura/voice-image-video-studio'
let host: HTMLDivElement, root: Root
const fetchMock = vi.fn()
beforeEach(() => {
  ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
  vi.stubGlobal('fetch', fetchMock)
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); vi.resetAllMocks() })
function lipButton() {
  return [...host.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Lip sync')
}
async function render(data: unknown) {
  fetchMock.mockResolvedValue({ ok: true, json: async () => data })
  await act(async () => { root.render(<VoiceImageVideoStudio audioHistory={[{ id: 'real-clip' } as any]} />) })
}
describe('fail-closed Image & Video capability gate', () => {
  it.each([{ configured: false }, { configured: true }, { configured: 'true', credits: 10 }])('hides controls for incomplete/unconfigured capability %j', async data => {
    await render(data)
    expect(lipButton()).toBeUndefined()
  })
  it('hides controls when capability lookup fails', async () => {
    fetchMock.mockRejectedValue(new Error('Offline'))
    await act(async () => root.render(<VoiceImageVideoStudio />))
    expect(lipButton()).toBeUndefined()
  })
  it('opens only the real lip-sync flow and passes current studio history/price', async () => {
    await render({ configured: true, credits: 10 })
    expect(lipButton()).toBeTruthy()
    act(() => lipButton()!.click())
    expect(host.querySelector('[data-testid="lip-sync-flow"]')?.textContent).toContain('1 clips · 10 credits')
    act(() => [...host.querySelectorAll('button')].find(button => button.textContent === 'Back')!.click())
    expect(host.querySelector('[data-testid="lip-sync-flow"]')).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toContain('capabilities=1')
  })
})
