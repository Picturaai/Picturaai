'use client'

import { useEffect, useState } from 'react'
import {
  COUNTRIES_CATALOG,
  DEFAULT_COUNTRY,
  buildLocalizedPricingPayload,
  convertUsdToLocal,
  formatLocalAmount,
  formatUsdAsLocal,
  getCountryByCode,
  getModelLocalPrice,
  getModelPriceFormatted,
  getStarterCreditsFormatted,
  getStarterCreditsLocal,
  resolveCountryFromTimezone,
  type CountryPricingProfile,
  type LocalizedPricingPayload,
} from '@/lib/pricing'

let cachedDetectedCountry: string | null = null
let inflightDetect: Promise<string> | null = null

async function detectClientIpCountry(): Promise<string | null> {
  // Primary lightweight client IP lookup
  try {
    const res = await fetch('https://ipwho.is/', {
      signal: AbortSignal.timeout(1800),
    })
    if (res.ok) {
      const data = await res.json()
      if (data?.success !== false && typeof data?.country_code === 'string' && data.country_code.length === 2) {
        return getCountryByCode(data.country_code).code
      }
    }
  } catch {
    // Try secondary provider
  }

  try {
    const res = await fetch('https://ipapi.co/json/', {
      signal: AbortSignal.timeout(1800),
    })
    if (res.ok) {
      const data = await res.json()
      if (typeof data?.country_code === 'string' && data.country_code.length === 2) {
        return getCountryByCode(data.country_code).code
      }
    }
  } catch {
    // Fall through to timezone/locale detection
  }

  return null
}

function detectBrowserTimezoneCountry(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    const fromTz = resolveCountryFromTimezone(tz)
    if (fromTz) return getCountryByCode(fromTz).code
  } catch {
    // Ignore Intl errors
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.language) {
      const match = navigator.language.match(/-([A-Z]{2})$/i)
      if (match) {
        return getCountryByCode(match[1]).code
      }
    }
  } catch {
    // Ignore navigator errors
  }

  return null
}

async function detectCountryOnce(): Promise<string> {
  if (cachedDetectedCountry) return cachedDetectedCountry
  if (inflightDetect) return inflightDetect

  inflightDetect = (async () => {
    // 1. Check server-side geo detection (/api/geo) from edge headers / visitor IP
    try {
      const res = await fetch('/api/geo', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (
          typeof data?.countryCode === 'string' &&
          data.countryCode.length === 2 &&
          data.detectedFrom === 'header'
        ) {
          const resolved = getCountryByCode(data.countryCode).code
          cachedDetectedCountry = resolved
          return resolved
        }
      }
    } catch {
      // Continue to client IP / timezone detection
    }

    // 2. Client-side IP geolocation (accurate behind reverse proxies / local preview)
    const clientIpCountry = await detectClientIpCountry()
    if (clientIpCountry) {
      cachedDetectedCountry = clientIpCountry
      return clientIpCountry
    }

    // 3. Browser timezone & locale fallback (instant, works offline & behind adblockers)
    const tzCountry = detectBrowserTimezoneCountry()
    if (tzCountry) {
      cachedDetectedCountry = tzCountry
      return tzCountry
    }

    cachedDetectedCountry = DEFAULT_COUNTRY.code
    return DEFAULT_COUNTRY.code
  })()

  return inflightDetect
}

export interface UseGeoPricingResult {
  country: CountryPricingProfile
  pricing: LocalizedPricingPayload
  loading: boolean
  countries: readonly CountryPricingProfile[]
  formatUsd: (usdAmount: number) => string
  convertUsd: (usdAmount: number) => number
  formatModelPrice: (modelId: string) => string
  getModelPrice: (modelId: string, count?: number) => number
  starterCreditsFormatted: string
  starterCreditsAmount: number
}

export function useGeoPricing(): UseGeoPricingResult {
  const [countryCode, setCountryCodeState] = useState<string>(DEFAULT_COUNTRY.code)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const init = async () => {
      // Immediately apply timezone hint if available before async IP check settles
      const quickTz = detectBrowserTimezoneCountry()
      if (quickTz && active) {
        setCountryCodeState(quickTz)
      }

      const detected = await detectCountryOnce()
      if (active) {
        setCountryCodeState(detected)
        setLoading(false)
      }
    }

    init()

    return () => {
      active = false
    }
  }, [])

  const country = getCountryByCode(countryCode)
  const pricing = buildLocalizedPricingPayload(country)

  return {
    country,
    pricing,
    loading,
    countries: COUNTRIES_CATALOG,
    formatUsd: (usdAmount: number) => formatUsdAsLocal(usdAmount, country.currency),
    convertUsd: (usdAmount: number) => convertUsdToLocal(usdAmount, country.currency),
    formatModelPrice: (modelId: string) => getModelPriceFormatted(modelId, country.currency),
    getModelPrice: (modelId: string, count = 1) =>
      getModelLocalPrice(modelId, country.currency, count),
    starterCreditsFormatted: getStarterCreditsFormatted(country.currency),
    starterCreditsAmount: getStarterCreditsLocal(country.currency),
  }
}

export { formatLocalAmount }
