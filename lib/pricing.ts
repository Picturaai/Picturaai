export const STARTER_CREDITS_USD = 15
export const NGN_PER_USD = 1550

/** Exact NGN base rates per model */
export const MODEL_PRICES_NGN: Record<string, number> = {
  'pi-1.0': 1,
  'pi-1.5-turbo': 3,
  'pi-2.0-pro': 4,
  'pi-atelier': 3,
  'picturagen-v2.5': 10,
  'picturasound-v1': 5,
  's3-pro': 5,
}

/** USD equivalents derived directly from MODEL_PRICES_NGN at 1 USD = ₦1,550 */
export const MODEL_PRICES_USD: Record<string, number> = {
  'pi-1.0': Number((MODEL_PRICES_NGN['pi-1.0'] / NGN_PER_USD).toFixed(6)),
  'pi-1.5-turbo': Number((MODEL_PRICES_NGN['pi-1.5-turbo'] / NGN_PER_USD).toFixed(6)),
  'pi-2.0-pro': Number((MODEL_PRICES_NGN['pi-2.0-pro'] / NGN_PER_USD).toFixed(6)),
  'pi-atelier': Number((MODEL_PRICES_NGN['pi-atelier'] / NGN_PER_USD).toFixed(6)),
  'picturagen-v2.5': Number((MODEL_PRICES_NGN['picturagen-v2.5'] / NGN_PER_USD).toFixed(6)),
  'picturasound-v1': Number((MODEL_PRICES_NGN['picturasound-v1'] / NGN_PER_USD).toFixed(6)),
  's3-pro': Number((MODEL_PRICES_NGN['s3-pro'] / NGN_PER_USD).toFixed(6)),
}

export const DEFAULT_IMAGE_MODEL_ID = 'pi-1.5-turbo'

export const UTILITY_PRICES_NGN = {
  upscale: 1,
  'remove-background': 1,
  'enhance-prompt': 0.5,
} as const

export const UTILITY_PRICES_USD = {
  upscale: Number((UTILITY_PRICES_NGN.upscale / NGN_PER_USD).toFixed(6)),
  'remove-background': Number((UTILITY_PRICES_NGN['remove-background'] / NGN_PER_USD).toFixed(6)),
  'enhance-prompt': Number((UTILITY_PRICES_NGN['enhance-prompt'] / NGN_PER_USD).toFixed(6)),
} as const

export type UtilityOperation = keyof typeof UTILITY_PRICES_USD

export interface CountryPricingProfile {
  code: string
  name: string
  demonym: string
  currency: string
  symbol: string
  /** 1 USD in this local currency (accurate mid-market reference rate) */
  rateFromUsd: number
  flag: string
  dialCode: string
  locale: string
  /** True for currencies where whole units are standard (JPY, KRW, TZS) */
  zeroDecimal?: boolean
}

export const COUNTRIES_CATALOG: readonly CountryPricingProfile[] = [
  {
    code: 'US',
    name: 'United States',
    demonym: 'US',
    currency: 'USD',
    symbol: '$',
    rateFromUsd: 1,
    flag: '🇺🇸',
    dialCode: '+1',
    locale: 'en-US',
  },
  {
    code: 'NG',
    name: 'Nigeria',
    demonym: 'Nigerian',
    currency: 'NGN',
    symbol: '₦',
    rateFromUsd: 1550,
    flag: '🇳🇬',
    dialCode: '+234',
    locale: 'en-NG',
    zeroDecimal: true,
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    demonym: 'UK',
    currency: 'GBP',
    symbol: '£',
    rateFromUsd: 0.79,
    flag: '🇬🇧',
    dialCode: '+44',
    locale: 'en-GB',
  },
  {
    code: 'DE',
    name: 'Germany',
    demonym: 'German',
    currency: 'EUR',
    symbol: '€',
    rateFromUsd: 0.92,
    flag: '🇩🇪',
    dialCode: '+49',
    locale: 'de-DE',
  },
  {
    code: 'FR',
    name: 'France',
    demonym: 'French',
    currency: 'EUR',
    symbol: '€',
    rateFromUsd: 0.92,
    flag: '🇫🇷',
    dialCode: '+33',
    locale: 'fr-FR',
  },
  {
    code: 'ES',
    name: 'Spain',
    demonym: 'Spanish',
    currency: 'EUR',
    symbol: '€',
    rateFromUsd: 0.92,
    flag: '🇪🇸',
    dialCode: '+34',
    locale: 'es-ES',
  },
  {
    code: 'IT',
    name: 'Italy',
    demonym: 'Italian',
    currency: 'EUR',
    symbol: '€',
    rateFromUsd: 0.92,
    flag: '🇮🇹',
    dialCode: '+39',
    locale: 'it-IT',
  },
  {
    code: 'NL',
    name: 'Netherlands',
    demonym: 'Dutch',
    currency: 'EUR',
    symbol: '€',
    rateFromUsd: 0.92,
    flag: '🇳🇱',
    dialCode: '+31',
    locale: 'nl-NL',
  },
  {
    code: 'CA',
    name: 'Canada',
    demonym: 'Canadian',
    currency: 'CAD',
    symbol: 'C$',
    rateFromUsd: 1.38,
    flag: '🇨🇦',
    dialCode: '+1',
    locale: 'en-CA',
  },
  {
    code: 'AU',
    name: 'Australia',
    demonym: 'Australian',
    currency: 'AUD',
    symbol: 'A$',
    rateFromUsd: 1.54,
    flag: '🇦🇺',
    dialCode: '+61',
    locale: 'en-AU',
  },
  {
    code: 'IN',
    name: 'India',
    demonym: 'Indian',
    currency: 'INR',
    symbol: '₹',
    rateFromUsd: 84,
    flag: '🇮🇳',
    dialCode: '+91',
    locale: 'en-IN',
  },
  {
    code: 'ZA',
    name: 'South Africa',
    demonym: 'South African',
    currency: 'ZAR',
    symbol: 'R',
    rateFromUsd: 18.2,
    flag: '🇿🇦',
    dialCode: '+27',
    locale: 'en-ZA',
  },
  {
    code: 'KE',
    name: 'Kenya',
    demonym: 'Kenyan',
    currency: 'KES',
    symbol: 'KSh',
    rateFromUsd: 129,
    flag: '🇰🇪',
    dialCode: '+254',
    locale: 'en-KE',
  },
  {
    code: 'GH',
    name: 'Ghana',
    demonym: 'Ghanaian',
    currency: 'GHS',
    symbol: 'GH₵',
    rateFromUsd: 15.5,
    flag: '🇬🇭',
    dialCode: '+233',
    locale: 'en-GH',
  },
  {
    code: 'JP',
    name: 'Japan',
    demonym: 'Japanese',
    currency: 'JPY',
    symbol: '¥',
    rateFromUsd: 152,
    flag: '🇯🇵',
    dialCode: '+81',
    locale: 'ja-JP',
    zeroDecimal: true,
  },
  {
    code: 'KR',
    name: 'South Korea',
    demonym: 'Korean',
    currency: 'KRW',
    symbol: '₩',
    rateFromUsd: 1380,
    flag: '🇰🇷',
    dialCode: '+82',
    locale: 'ko-KR',
    zeroDecimal: true,
  },
  {
    code: 'BR',
    name: 'Brazil',
    demonym: 'Brazilian',
    currency: 'BRL',
    symbol: 'R$',
    rateFromUsd: 5.8,
    flag: '🇧🇷',
    dialCode: '+55',
    locale: 'pt-BR',
  },
  {
    code: 'MX',
    name: 'Mexico',
    demonym: 'Mexican',
    currency: 'MXN',
    symbol: 'MX$',
    rateFromUsd: 20,
    flag: '🇲🇽',
    dialCode: '+52',
    locale: 'es-MX',
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    demonym: 'UAE',
    currency: 'AED',
    symbol: 'AED ',
    rateFromUsd: 3.67,
    flag: '🇦🇪',
    dialCode: '+971',
    locale: 'en-AE',
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    demonym: 'Saudi',
    currency: 'SAR',
    symbol: 'SAR ',
    rateFromUsd: 3.75,
    flag: '🇸🇦',
    dialCode: '+966',
    locale: 'en-SA',
  },
  {
    code: 'SG',
    name: 'Singapore',
    demonym: 'Singapore',
    currency: 'SGD',
    symbol: 'S$',
    rateFromUsd: 1.34,
    flag: '🇸🇬',
    dialCode: '+65',
    locale: 'en-SG',
  },
  {
    code: 'CH',
    name: 'Switzerland',
    demonym: 'Swiss',
    currency: 'CHF',
    symbol: 'CHF ',
    rateFromUsd: 0.88,
    flag: '🇨🇭',
    dialCode: '+41',
    locale: 'de-CH',
  },
  {
    code: 'PH',
    name: 'Philippines',
    demonym: 'Philippine',
    currency: 'PHP',
    symbol: '₱',
    rateFromUsd: 58,
    flag: '🇵🇭',
    dialCode: '+63',
    locale: 'en-PH',
  },
  {
    code: 'EG',
    name: 'Egypt',
    demonym: 'Egyptian',
    currency: 'EGP',
    symbol: 'E£',
    rateFromUsd: 49,
    flag: '🇪🇬',
    dialCode: '+20',
    locale: 'en-EG',
  },
  {
    code: 'TZ',
    name: 'Tanzania',
    demonym: 'Tanzanian',
    currency: 'TZS',
    symbol: 'TSh',
    rateFromUsd: 2650,
    flag: '🇹🇿',
    dialCode: '+255',
    locale: 'en-TZ',
    zeroDecimal: true,
  },
] as const

export const DEFAULT_COUNTRY: CountryPricingProfile = COUNTRIES_CATALOG[0]

const COUNTRY_BY_CODE = new Map<string, CountryPricingProfile>(
  COUNTRIES_CATALOG.map((c) => [c.code.toUpperCase(), c])
)

const COUNTRY_BY_CURRENCY = new Map<string, CountryPricingProfile>()
for (const profile of COUNTRIES_CATALOG) {
  if (!COUNTRY_BY_CURRENCY.has(profile.currency)) {
    COUNTRY_BY_CURRENCY.set(profile.currency, profile)
  }
}

/** Additional Eurozone and common ISO country codes mapped to our catalog */
const COUNTRY_ALIASES: Record<string, string> = {
  IE: 'DE',
  PT: 'ES',
  BE: 'FR',
  AT: 'DE',
  FI: 'DE',
  GR: 'DE',
  LU: 'FR',
  UK: 'GB',
}

export function getCountryByCode(code?: string | null): CountryPricingProfile {
  if (!code) return DEFAULT_COUNTRY
  const normalized = code.trim().toUpperCase()
  const direct = COUNTRY_BY_CODE.get(normalized)
  if (direct) return direct
  const aliased = COUNTRY_ALIASES[normalized]
  if (aliased) return COUNTRY_BY_CODE.get(aliased) ?? DEFAULT_COUNTRY
  return DEFAULT_COUNTRY
}

export function getCountryByCurrency(currency?: string | null): CountryPricingProfile {
  if (!currency) return DEFAULT_COUNTRY
  return COUNTRY_BY_CURRENCY.get(currency.trim().toUpperCase()) ?? DEFAULT_COUNTRY
}

export function getModelNgnPrice(modelId?: string | null): number {
  if (!modelId) return MODEL_PRICES_NGN[DEFAULT_IMAGE_MODEL_ID]
  const key = modelId.trim().toLowerCase()
  if (key in MODEL_PRICES_NGN) {
    return MODEL_PRICES_NGN[key]
  }
  if (key.includes('1.0')) return MODEL_PRICES_NGN['pi-1.0']
  if (key.includes('2.0')) return MODEL_PRICES_NGN['pi-2.0-pro']
  if (key.includes('atelier')) return MODEL_PRICES_NGN['pi-atelier']
  if (key.includes('sound') || key.includes('s3-pro') || key.includes('audio')) return MODEL_PRICES_NGN['picturasound-v1']
  if (key.includes('video') || key.includes('gen-v2.5')) return MODEL_PRICES_NGN['picturagen-v2.5']
  return MODEL_PRICES_NGN[DEFAULT_IMAGE_MODEL_ID]
}

export function getModelUsdPrice(modelId?: string | null): number {
  const ngn = getModelNgnPrice(modelId)
  return Number((ngn / NGN_PER_USD).toFixed(6))
}

export function convertUsdToLocal(usdAmount: number, currencyCode?: string | null): number {
  const profile = getCountryByCurrency(currencyCode)
  const raw = usdAmount * profile.rateFromUsd
  if (profile.zeroDecimal && raw >= 1) {
    return Math.round(raw)
  }
  if (raw > 0 && raw < 0.01) {
    return Number(raw.toFixed(4))
  }
  return Number(raw.toFixed(2))
}

export function formatLocalAmount(amount: number, currencyCode?: string | null): string {
  const profile = getCountryByCurrency(currencyCode)
  const isWhole = Math.abs(amount - Math.round(amount)) < 1e-6
  let decimals: number
  if (amount > 0 && amount < 0.01) {
    decimals = 4
  } else if (profile.zeroDecimal) {
    decimals = amount >= 1 && isWhole ? 0 : 2
  } else {
    decimals = isWhole && amount >= 10 ? 0 : 2
  }

  const formattedNumber = amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

  return `${profile.symbol}${formattedNumber}`
}

export function formatUsdAsLocal(usdAmount: number, currencyCode?: string | null): string {
  const local = convertUsdToLocal(usdAmount, currencyCode)
  return formatLocalAmount(local, currencyCode)
}

export function getModelLocalPrice(
  modelId: string | null | undefined,
  currencyCode?: string | null,
  count = 1
): number {
  const profile = getCountryByCurrency(currencyCode)
  const ngnUnit = getModelNgnPrice(modelId)
  if (profile.currency === 'NGN') {
    const exact = ngnUnit * count
    return Math.abs(exact - Math.round(exact)) < 1e-6 ? Math.round(exact) : Number(exact.toFixed(2))
  }
  const unitUsd = ngnUnit / NGN_PER_USD
  return convertUsdToLocal(unitUsd * count, profile.currency)
}

export function getModelPriceFormatted(
  modelId: string | null | undefined,
  currencyCode?: string | null
): string {
  const local = getModelLocalPrice(modelId, currencyCode, 1)
  return formatLocalAmount(local, currencyCode)
}

export function getUtilityLocalPrice(
  operation: UtilityOperation,
  currencyCode?: string | null,
  count = 1
): number {
  const profile = getCountryByCurrency(currencyCode)
  const ngnUnit = UTILITY_PRICES_NGN[operation]
  if (profile.currency === 'NGN') {
    const exact = ngnUnit * count
    return Math.abs(exact - Math.round(exact)) < 1e-6 ? Math.round(exact) : Number(exact.toFixed(2))
  }
  const unitUsd = ngnUnit / NGN_PER_USD
  return convertUsdToLocal(unitUsd * count, profile.currency)
}

export function getStarterCreditsLocal(currencyCode?: string | null): number {
  return convertUsdToLocal(STARTER_CREDITS_USD, currencyCode)
}

export function getStarterCreditsFormatted(currencyCode?: string | null): string {
  return formatLocalAmount(getStarterCreditsLocal(currencyCode), currencyCode)
}

export function getAllCurrencyStarterCredits(): Record<string, number> {
  const out: Record<string, number> = {}
  for (const c of COUNTRIES_CATALOG) {
    if (!(c.currency in out)) {
      out[c.currency] = getStarterCreditsLocal(c.currency)
    }
  }
  return out
}

export function getModelLocalPriceMap(modelId: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const c of COUNTRIES_CATALOG) {
    if (!(c.currency in out)) {
      out[c.currency] = getModelLocalPrice(modelId, c.currency, 1)
    }
  }
  return out
}

export function buildLocalizedPricingPayload(profile: CountryPricingProfile) {
  const models: Record<string, { usd: number; ngn: number; local: number; formatted: string }> = {}
  for (const [modelId, ngn] of Object.entries(MODEL_PRICES_NGN)) {
    const usd = MODEL_PRICES_USD[modelId]
    const local = getModelLocalPrice(modelId, profile.currency, 1)
    models[modelId] = {
      usd,
      ngn,
      local,
      formatted: formatLocalAmount(local, profile.currency),
    }
  }

  const utilities: Record<UtilityOperation, { usd: number; ngn: number; local: number; formatted: string }> = {
    upscale: {
      usd: UTILITY_PRICES_USD.upscale,
      ngn: UTILITY_PRICES_NGN.upscale,
      local: getUtilityLocalPrice('upscale', profile.currency, 1),
      formatted: formatLocalAmount(getUtilityLocalPrice('upscale', profile.currency, 1), profile.currency),
    },
    'remove-background': {
      usd: UTILITY_PRICES_USD['remove-background'],
      ngn: UTILITY_PRICES_NGN['remove-background'],
      local: getUtilityLocalPrice('remove-background', profile.currency, 1),
      formatted: formatLocalAmount(getUtilityLocalPrice('remove-background', profile.currency, 1), profile.currency),
    },
    'enhance-prompt': {
      usd: UTILITY_PRICES_USD['enhance-prompt'],
      ngn: UTILITY_PRICES_NGN['enhance-prompt'],
      local: getUtilityLocalPrice('enhance-prompt', profile.currency, 1),
      formatted: formatLocalAmount(getUtilityLocalPrice('enhance-prompt', profile.currency, 1), profile.currency),
    },
  }

  const starterCredits = getStarterCreditsLocal(profile.currency)
  const starterCreditsFormatted = formatLocalAmount(starterCredits, profile.currency)

  return {
    countryCode: profile.code,
    country: profile.name,
    demonym: profile.demonym,
    flag: profile.flag,
    dialCode: profile.dialCode,
    currency: profile.currency,
    symbol: profile.symbol,
    rateFromUsd: profile.rateFromUsd,
    starterCreditsUsd: STARTER_CREDITS_USD,
    starterCredits,
    starterCreditsFormatted,
    models,
    utilities,
  }
}

export type LocalizedPricingPayload = ReturnType<typeof buildLocalizedPricingPayload>

/**
 * Resolves a visitor's country profile from an explicit override, CDN/edge geo
 * headers, or Accept-Language region tag. Falls back cleanly to US (USD).
 */
export function resolveCountryFromHeaders(
  headers: Pick<Headers, 'get'>,
  explicitCountry?: string | null
): { profile: CountryPricingProfile; source: 'query' | 'header' | 'language' | 'default' } {
  if (explicitCountry && explicitCountry.trim()) {
    const code = explicitCountry.trim().toUpperCase()
    if (COUNTRY_BY_CODE.has(code) || COUNTRY_ALIASES[code]) {
      return { profile: getCountryByCode(code), source: 'query' }
    }
  }

  const headerKeys = [
    'x-vercel-ip-country',
    'cf-ipcountry',
    'x-country-code',
    'x-geo-country',
    'x-appengine-country',
  ]
  for (const key of headerKeys) {
    const val = headers.get(key)?.trim().toUpperCase()
    if (val && val !== 'XX' && val !== 'T1' && (COUNTRY_BY_CODE.has(val) || COUNTRY_ALIASES[val])) {
      return { profile: getCountryByCode(val), source: 'header' }
    }
  }

  const acceptLang = headers.get('accept-language')
  if (acceptLang) {
    const regionMatch = acceptLang.match(/[a-z]{2,3}-([A-Z]{2})\b/)
    if (regionMatch) {
      const code = regionMatch[1].toUpperCase()
      if (COUNTRY_BY_CODE.has(code) || COUNTRY_ALIASES[code]) {
        return { profile: getCountryByCode(code), source: 'language' }
      }
    }
  }

  return { profile: DEFAULT_COUNTRY, source: 'default' }
}

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'Africa/Lagos': 'NG',
  'Africa/Accra': 'GH',
  'Africa/Nairobi': 'KE',
  'Africa/Johannesburg': 'ZA',
  'Africa/Cairo': 'EG',
  'Europe/London': 'GB',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Amsterdam': 'NL',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Dublin': 'IE',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Tokyo': 'JP',
  'Asia/Singapore': 'SG',
  'Asia/Dubai': 'AE',
  'Asia/Manila': 'PH',
  'Asia/Karachi': 'PK',
  'Asia/Seoul': 'KR',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Montreal': 'CA',
  'America/Sao_Paulo': 'BR',
  'America/Mexico_City': 'MX',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'Pacific/Honolulu': 'US',
}

/**
 * Resolves a country code from an IANA timezone string (e.g. "Africa/Lagos" -> "NG").
 * Returns null if the timezone does not map to a specific country.
 */
export function resolveCountryFromTimezone(timeZone?: string | null): string | null {
  if (!timeZone || typeof timeZone !== 'string') return null
  const trimmed = timeZone.trim()
  if (TIMEZONE_TO_COUNTRY[trimmed]) {
    return TIMEZONE_TO_COUNTRY[trimmed]
  }
  return null
}

