import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))
vi.mock('@/components/pictura/navbar', () => ({ Navbar: () => null }))
vi.mock('@/components/pictura/footer', () => ({ Footer: () => null }))
vi.mock('@/components/pictura/open-source-banner', () => ({ OpenSourceBanner: () => null }))

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root

/** Visitor country as the edge geo header would report it. */
function stubGeo(countryCode: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (String(url).includes('/api/geo')) {
        return new Response(JSON.stringify({ countryCode, detectedFrom: 'header' }), { status: 200 })
      }
      throw new Error('offline')
    }),
  )
}

async function renderPricing(countryCode: string) {
  stubGeo(countryCode)
  vi.resetModules() // the geo hook caches the detected country per module instance
  const { default: PricingPage } = await import('@/app/pricing/page')
  await act(async () => {
    root.render(<PricingPage />)
  })
  // let the detection promise settle and the price roll finish
  await act(async () => {
    await new Promise((r) => setTimeout(r, 450))
  })
}

const text = () => container.textContent ?? ''
/** The settled price(s) in a card: the last rolled-in value of each rolling slot. */
const prices = (selector: string) =>
  Array.from(container.querySelectorAll(`${selector} [data-price]`))
    .filter((n) => !n.nextElementSibling)
    .map((n) => n.textContent)

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    },
  )
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }))
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

describe('pricing page', () => {
  it.each([
    ['NG', 'Nigeria', 'Nigerian'],
    ['US', 'United States', 'US Beta'],
    ['GB', 'United Kingdom', 'UK Beta'],
  ])('shows no country or localisation notice for %s visitors', async (code, name, demonym) => {
    await renderPricing(code)
    const t = text()
    expect(t).not.toMatch(/localized|localised|prices shown|showing .* pricing|detected/i)
    expect(t).not.toContain(name)
    expect(t).not.toContain(demonym)
    expect(t).not.toMatch(/1 USD =/)
  })

  it('renders local prices on the plans, model cards and utility rows', async () => {
    await renderPricing('NG')
    expect(container.querySelectorAll('[data-plan]')).toHaveLength(2)
    expect(container.querySelector('[data-recommended="true"]')?.getAttribute('data-plan')).toBe('Developer API')
    expect(text()).toContain('₦0')
    expect(prices('[data-plan="Developer API"]')).toEqual(['₦1'])
    expect(prices('[data-model="pi-1.0"]')).toEqual(['₦1'])
    expect(prices('[data-model="pi-1.5-turbo"]')).toEqual(['₦3'])
    expect(prices('[data-model="picturasound-v1"]')).toEqual(['₦5'])
    expect(prices('[data-utility="enhance-prompt"]')).toEqual(['₦0.50'])
  })

  it('converts prices for other currencies', async () => {
    await renderPricing('US')
    const turbo = prices('[data-model="pi-1.5-turbo"]')[0] ?? ''
    expect(turbo.startsWith('$')).toBe(true)
    expect(text()).toContain('$0')
  })

  it('switches every price to per 1,000 generations', async () => {
    await renderPricing('NG')
    const toggle = container.querySelector('[role="switch"]') as HTMLButtonElement
    expect(toggle.getAttribute('aria-checked')).toBe('false')
    await act(async () => {
      toggle.click()
    })
    await act(async () => {
      await new Promise((r) => setTimeout(r, 450))
    })
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    expect(prices('[data-plan="Developer API"]')[0]).toBe('₦1,000')
    expect(prices('[data-model="pi-1.5-turbo"]')[0]).toBe('₦3,000')
    expect(prices('[data-utility="enhance-prompt"]')[0]).toBe('₦500')
    expect(text()).toContain('per 1,000 images')
  })
})
