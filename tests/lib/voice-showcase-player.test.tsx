import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PicturaSoundShowcase } from '@/components/pictura/picturasound-showcase'

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
const fetchMock = vi.fn()

function button(name: string) {
  const found = Array.from(container.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === name)
  if (!found) throw new Error(`No button "${name}"; have: ${Array.from(container.querySelectorAll('button')).map((b) => b.getAttribute('aria-label')).join(' | ')}`)
  return found
}

async function render(demo = false) {
  await act(async () => {
    root.render(<PicturaSoundShowcase demo={demo} />)
  })
}

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  URL.createObjectURL = vi.fn(() => 'blob:sample')
  URL.revokeObjectURL = vi.fn()
  const playing = new WeakSet<HTMLMediaElement>()
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) {
    return !playing.has(this)
  })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    playing.add(this)
    this.dispatchEvent(new Event('play'))
    return Promise.resolve()
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    playing.delete(this)
    this.dispatchEvent(new Event('pause'))
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('PicturaSoundShowcase player', () => {
  it('opens with Amara featured, her script and chips, without fetching audio', async () => {
    await render()
    const stage = container.querySelector('article')!
    expect(stage.getAttribute('aria-label')).toBe('Amara, Customer support voice')
    expect(stage.textContent).toContain('Nigerian English')
    expect(stage.textContent).toContain('Ready to play')
    expect(container.querySelector('blockquote')!.getAttribute('aria-label')).toContain('priority delivery')
    expect(button('Play Amara, Customer support').getAttribute('aria-pressed')).toBe('true')
    expect(container.querySelector('[role="slider"]')!.getAttribute('aria-disabled')).toBe('true')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('lists all four voices once each with their roles on one line', async () => {
    await render()
    const items = container.querySelectorAll('ul[aria-label="Nigerian voices"] > li')
    expect(items).toHaveLength(4)
    expect(Array.from(items).map((li) => li.textContent)).toEqual([
      'AmaraCustomer support',
      'TundeNarrator',
      'ChidiPodcast host',
      'ZainabVoice agent',
    ])
    for (const li of items) expect(li.querySelector('.whitespace-nowrap')).not.toBeNull()
  })

  it('picking a voice loads it from the showcase route, features it and plays', async () => {
    fetchMock.mockResolvedValue(new Response(new Blob(['mp3'], { type: 'audio/mpeg' }), { status: 200 }))
    await render()
    await act(async () => {
      button('Play Tunde, Narrator').click()
    })
    expect(fetchMock).toHaveBeenCalledWith('/api/voice/showcase-preview?preset=narrator', { method: 'GET' })
    expect(container.querySelector('article')!.getAttribute('aria-label')).toBe('Tunde, Narrator voice')
    expect(container.textContent).toContain('Now playing')
    expect(button('Pause Narrator voice sample')).toBeTruthy()
    expect(button('Pause Tunde, Narrator').getAttribute('aria-pressed')).toBe('true')

    await act(async () => {
      button('Pause Narrator voice sample').click()
    })
    expect(container.textContent).toContain('Ready to play')
    expect(button('Play Narrator voice sample')).toBeTruthy()

    // Second play reuses the cached sample.
    await act(async () => {
      button('Play Narrator voice sample').click()
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('shows the route error inline instead of playing another voice', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: 'Voice preview engine is not configured on this server.' }), { status: 503 })
    )
    await render(true)
    await act(async () => {
      button('Play Zainab, Voice agent').click()
    })
    expect(container.querySelector('[role="alert"]')!.textContent).toBe('Voice preview engine is not configured on this server.')
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
    expect(container.querySelector('article h2')!.textContent).toBe('Zainab')
  })

  it('demo view is a single portrait column with a heading and four voice tiles', async () => {
    await render(true)
    expect(container.querySelector('h1')!.textContent).toBe('Nigerian voices.Made for your story.')
    expect(container.querySelectorAll('button[aria-pressed]')).toHaveLength(4)
    expect(container.querySelector('section')!.className).toContain('max-w-[432px]')
  })
})
