import { NextRequest, NextResponse } from 'next/server'
import {
  COUNTRIES_CATALOG,
  buildLocalizedPricingPayload,
  getCountryByCode,
  resolveCountryFromHeaders,
} from '@/lib/pricing'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const explicitCountry = searchParams.get('country')

  let { profile, source } = resolveCountryFromHeaders(request.headers, explicitCountry)

  // If no explicit country and no edge geo header, try a quick server-side IP lookup
  // using client IP when publicly routable (short 1200ms timeout so it never stalls).
  if (source === 'default' || source === 'language') {
    const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    const isPrivateIp =
      !forwardedFor ||
      forwardedFor === '127.0.0.1' ||
      forwardedFor === '::1' ||
      forwardedFor.startsWith('10.') ||
      forwardedFor.startsWith('192.168.') ||
      forwardedFor.startsWith('172.')

    if (!isPrivateIp) {
      try {
        const res = await fetch(`https://ipapi.co/${encodeURIComponent(forwardedFor)}/country/`, {
          signal: AbortSignal.timeout(1200),
          cache: 'no-store',
        })
        if (res.ok) {
          const code = (await res.text()).trim().toUpperCase()
          if (/^[A-Z]{2}$/.test(code)) {
            profile = getCountryByCode(code)
            source = 'header'
          }
        }
      } catch {
        // Keep header/language/default profile cleanly
      }
    }
  }

  const payload = buildLocalizedPricingPayload(profile)

  return NextResponse.json(
    {
      ...payload,
      detectedFrom: source,
      supportedCountriesCount: COUNTRIES_CATALOG.length,
    },
    {
      headers: {
        'Cache-Control': 'private, no-store, max-age=0',
      },
    }
  )
}
