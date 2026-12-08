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

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ fill: _f, sizes: _s, priority: _p, ...rest }: Record<string, unknown>) => <img {...(rest as React.ImgHTMLAttributes<HTMLImageElement>)} />,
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

const featuredName = () => container.querySelector('li[data-featured="true"] article')!.getAttribute('aria-label')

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
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    }
  )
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

describe('PicturaSoundShowcase', () => {
  it('opens with Amara featured among four illustrated cards, her script shown, nothing fetched', async () => {
    await render()
    expect(container.querySelectorAll('ul[aria-label="Nigerian voices"] > li')).toHaveLength(4)
    expect(featuredName()).toBe('Amara, Customer support voice')
    expect(container.textContent).toContain('Ready to play')
    expect(container.querySelector('blockquote')!.getAttribute('aria-label')).toContain('priority delivery')
    expect(container.querySelectorAll('img[src^="/images/voice/voice_card_"]')).toHaveLength(4)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('says how to use the voice: studio link, API docs and a request with its voice ID', async () => {
    await render()
    const links = Array.from(container.querySelectorAll('a')).map((a) => [a.textContent, a.getAttribute('href')])
    expect(links).toContainEqual(['Try in studio', '/voice'])
    expect(links).toContainEqual(['API docs', '/api-docs'])
    expect(container.querySelector('pre')!.textContent).toContain('"referenceId": "bd08f3f4…4382"')
    expect(container.textContent).toContain('POST /api/voice/tts')

    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    await act(async () => {
      button('Copy API request for Amara').click()
    })
    expect(writeText.mock.calls[0][0]).toContain('"referenceId":"bd08f3f4161b43258d7e02fcc0234382"')
  })

  it('auto-advances the featured voice when its timer bar finishes, and stops once a visitor picks one', async () => {
    await render()
    const fill = container.querySelector('[data-cycle-fill]')!
    expect(fill).not.toBeNull()
    await act(async () => {
      fill.dispatchEvent(new Event('animationend', { bubbles: true }))
      fill.dispatchEvent(new Event('webkitAnimationEnd', { bubbles: true }))
    })
    expect(featuredName()).toBe('Tunde, Narrator voice')

    await act(async () => {
      button('Show Zainab, Voice agent').click()
    })
    expect(featuredName()).toBe('Zainab, Voice agent voice')
    expect(container.querySelector('[data-cycle-fill]')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('plays a card from its plate: loads the showcase route, features it, pauses and replays from cache', async () => {
    fetchMock.mockResolvedValue(new Response(new Blob(['mp3'], { type: 'audio/mpeg' }), { status: 200 }))
    await render()
    await act(async () => {
      button('Play Chidi, Podcast host').click()
    })
    expect(fetchMock).toHaveBeenCalledWith('/api/voice/showcase-preview?preset=podcast-host', { method: 'GET' })
    expect(featuredName()).toBe('Chidi, Podcast host voice')
    expect(container.textContent).toContain('Now playing')
    expect(button('Pause Podcast host voice sample').getAttribute('aria-pressed')).toBe('true')

    await act(async () => {
      button('Pause Podcast host voice sample').click()
    })
    expect(button('Play Podcast host voice sample')).toBeTruthy()

    await act(async () => {
      button('Play Podcast host voice sample').click()
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Now playing')
  })

  it('shows the route error inline instead of playing another voice', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: 'Voice preview engine is not configured on this server.' }), { status: 503 })
    )
    await render()
    await act(async () => {
      button('Play Customer support voice sample').click()
    })
    expect(container.querySelector('[role="alert"]')!.textContent).toBe('Voice preview engine is not configured on this server.')
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
  })

  it('demo view stays a single portrait column with four playable tiles', async () => {
    await render(true)
    expect(container.querySelector('h1')!.textContent).toBe('Nigerian voices.Made for your story.')
    expect(container.querySelectorAll('button[aria-pressed]')).toHaveLength(4)
    expect(container.querySelector('section')!.className).toContain('max-w-[432px]')
  })
})
