'use client'

import { useCallback, useEffect, useState } from 'react'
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
  type CountryPricingProfile,
  type LocalizedPricingPayload,
} from '@/lib/pricing'

const COUNTRY_STORAGE_KEY = 'pictura_country_code'
const COUNTRY_CHANGE_EVENT = 'pictura:country-changed'

let cachedDetectedCountry: string | null = null
let inflightDetect: Promise<string> | null = null

async function detectCountryOnce(): Promise<string> {
  if (cachedDetectedCountry) return cachedDetectedCountry
  if (inflightDetect) return inflightDetect

  inflightDetect = (async () => {
    try {
      const res = await fetch('/api/geo', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (typeof data?.countryCode === 'string' && data.countryCode.length === 2) {
          // If server defaulted to US (e.g., localhost without edge headers), try fast browser ipapi fallback once
          if (data.detectedFrom === 'default') {
            try {
              const clientRes = await fetch('https://ipapi.co/json/', {
                signal: AbortSignal.timeout(1500),
              })
              if (clientRes.ok) {
                const clientGeo = await clientRes.json()
                if (typeof clientGeo?.country_code === 'string' && clientGeo.country_code.length === 2) {
                  const resolved = getCountryByCode(clientGeo.country_code).code
                  cachedDetectedCountry = resolved
                  return resolved
                }
              }
            } catch {
              // Keep server default cleanly
            }
          }
          const resolved = getCountryByCode(data.countryCode).code
          cachedDetectedCountry = resolved
          return resolved
        }
      }
    } catch {
      // Fall back to browser locale region if available
      if (typeof navigator !== 'undefined' && navigator.language) {
        const match = navigator.language.match(/-([A-Z]{2})$/i)
        if (match) {
          const resolved = getCountryByCode(match[1]).code
          cachedDetectedCountry = resolved
          return resolved
        }
      }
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
  isManualSelection: boolean
  countries: readonly CountryPricingProfile[]
  setCountryCode: (code: string) => void
  resetToDetected: () => void
  formatUsd: (usdAmount: number) => string
  convertUsd: (usdAmount: number) => number
  formatModelPrice: (modelId: string) => string
  getModelPrice: (modelId: string, count?: number) => number
  starterCreditsFormatted: string
  starterCreditsAmount: number
}

export function useGeoPricing(): UseGeoPricingResult {
  const [countryCode, setCountryCodeState] = useState<string>(DEFAULT_COUNTRY.code)
  const [isManualSelection, setIsManualSelection] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const init = async () => {
      try {
        const saved = localStorage.getItem(COUNTRY_STORAGE_KEY)
        if (saved) {
          const resolved = getCountryByCode(saved).code
          if (active) {
            setCountryCodeState(resolved)
            setIsManualSelection(true)
            setLoading(false)
          }
          return
        }
      } catch {
        // Ignore storage read failures
      }

      const detected = await detectCountryOnce()
      if (active) {
        setCountryCodeState(detected)
        setIsManualSelection(false)
        setLoading(false)
      }
    }

    init()

    const onCountryChange = (event: Event) => {
      const custom = event as CustomEvent<{ code: string; manual: boolean }>
      if (custom.detail?.code) {
        setCountryCodeState(getCountryByCode(custom.detail.code).code)
        setIsManualSelection(Boolean(custom.detail.manual))
        setLoading(false)
      }
    }

    window.addEventListener(COUNTRY_CHANGE_EVENT, onCountryChange)
    return () => {
      active = false
      window.removeEventListener(COUNTRY_CHANGE_EVENT, onCountryChange)
    }
  }, [])

  const setCountryCode = useCallback((code: string) => {
    const resolved = getCountryByCode(code).code
    try {
      localStorage.setItem(COUNTRY_STORAGE_KEY, resolved)
    } catch {
      // Ignore storage write failures
    }
    setCountryCodeState(resolved)
    setIsManualSelection(true)
    setLoading(false)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(COUNTRY_CHANGE_EVENT, { detail: { code: resolved, manual: true } })
      )
    }
  }, [])

  const resetToDetected = useCallback(async () => {
    try {
      localStorage.removeItem(COUNTRY_STORAGE_KEY)
    } catch {
      // Ignore
    }
    cachedDetectedCountry = null
    inflightDetect = null
    const detected = await detectCountryOnce()
    setCountryCodeState(detected)
    setIsManualSelection(false)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(COUNTRY_CHANGE_EVENT, { detail: { code: detected, manual: false } })
      )
    }
  }, [])

  const country = getCountryByCode(countryCode)
  const pricing = buildLocalizedPricingPayload(country)

  return {
    country,
    pricing,
    loading,
    isManualSelection,
    countries: COUNTRIES_CATALOG,
    setCountryCode,
    resetToDetected,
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
