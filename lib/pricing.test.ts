import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COUNTRIES_CATALOG,
  MODEL_PRICES_USD,
  STARTER_CREDITS_USD,
  buildLocalizedPricingPayload,
  convertUsdToLocal,
  formatUsdAsLocal,
  getCountryByCode,
  getModelLocalPrice,
  getModelUsdPrice,
  getStarterCreditsFormatted,
  getStarterCreditsLocal,
  resolveCountryFromHeaders,
} from './pricing'

test('STARTER_CREDITS_USD is $15 and core model prices match specification', () => {
  assert.equal(STARTER_CREDITS_USD, 15)
  assert.equal(MODEL_PRICES_USD['pi-1.0'], 0.1)
  assert.equal(MODEL_PRICES_USD['pi-1.5-turbo'], 0.3)
  assert.equal(getModelUsdPrice('pi-1.0'), 0.1)
  assert.equal(getModelUsdPrice('pi-1.5-turbo'), 0.3)
})

test('USD and NGN conversions for models and $15 starter credits are exact', () => {
  assert.equal(getStarterCreditsLocal('USD'), 15)
  assert.equal(getStarterCreditsFormatted('USD'), '$15')
  assert.equal(getModelLocalPrice('pi-1.0', 'USD'), 0.1)
  assert.equal(getModelLocalPrice('pi-1.5-turbo', 'USD'), 0.3)
  assert.equal(formatUsdAsLocal(0.1, 'USD'), '$0.10')
  assert.equal(formatUsdAsLocal(0.3, 'USD'), '$0.30')

  // Nigeria (1 USD = 1,550 NGN)
  assert.equal(getStarterCreditsLocal('NGN'), 23250)
  assert.equal(getStarterCreditsFormatted('NGN'), '₦23,250')
  assert.equal(getModelLocalPrice('pi-1.0', 'NGN'), 155)
  assert.equal(getModelLocalPrice('pi-1.5-turbo', 'NGN'), 465)
  assert.equal(
    getModelLocalPrice('pi-1.5-turbo', 'NGN'),
    getModelLocalPrice('pi-1.0', 'NGN') * 3
  )
})

test('international currency conversions maintain accurate proportionality', () => {
  assert.equal(getStarterCreditsLocal('GBP'), 11.85)
  assert.equal(getStarterCreditsFormatted('GBP'), '£11.85')
  assert.equal(formatUsdAsLocal(0.1, 'GBP'), '£0.08')
  assert.equal(formatUsdAsLocal(0.3, 'GBP'), '£0.24')

  assert.equal(getStarterCreditsLocal('EUR'), 13.8)
  assert.equal(getStarterCreditsFormatted('EUR'), '€13.80')
  assert.equal(formatUsdAsLocal(0.1, 'EUR'), '€0.09')
  assert.equal(formatUsdAsLocal(0.3, 'EUR'), '€0.28')

  assert.equal(getStarterCreditsLocal('INR'), 1260)
  assert.equal(getStarterCreditsFormatted('INR'), '₹1,260')
  assert.equal(getModelLocalPrice('pi-1.0', 'INR'), 8.4)
  assert.equal(getModelLocalPrice('pi-1.5-turbo', 'INR'), 25.2)

  assert.equal(getStarterCreditsLocal('KES'), 1935)
  assert.equal(getStarterCreditsLocal('GHS'), 232.5)
  assert.equal(getStarterCreditsLocal('JPY'), 2280)
  assert.equal(getStarterCreditsLocal('CAD'), 20.7)
  assert.equal(getStarterCreditsLocal('AUD'), 23.1)
  assert.equal(getStarterCreditsLocal('ZAR'), 273)
  assert.equal(getStarterCreditsLocal('BRL'), 87)
  assert.equal(convertUsdToLocal(0.3, 'MXN'), 6)
})

test('resolveCountryFromHeaders prioritizes query override, geo headers, then language', () => {
  const fakeHeaders = (map: Record<string, string>) => ({
    get(key: string) {
      return map[key.toLowerCase()] ?? null
    },
  })

  const fromQuery = resolveCountryFromHeaders(
    fakeHeaders({ 'x-vercel-ip-country': 'GB' }),
    'NG'
  )
  assert.equal(fromQuery.profile.code, 'NG')
  assert.equal(fromQuery.source, 'query')

  const fromHeader = resolveCountryFromHeaders(
    fakeHeaders({ 'cf-ipcountry': 'GB' })
  )
  assert.equal(fromHeader.profile.code, 'GB')
  assert.equal(fromHeader.source, 'header')

  const fromLang = resolveCountryFromHeaders(
    fakeHeaders({ 'accept-language': 'en-NG,en;q=0.9' })
  )
  assert.equal(fromLang.profile.code, 'NG')
  assert.equal(fromLang.source, 'language')

  const fallback = resolveCountryFromHeaders(fakeHeaders({}))
  assert.equal(fallback.profile.code, 'US')
  assert.equal(fallback.source, 'default')
})

test('buildLocalizedPricingPayload includes formatted model prices and starter credits', () => {
  const ng = buildLocalizedPricingPayload(getCountryByCode('NG'))
  assert.equal(ng.country, 'Nigeria')
  assert.equal(ng.currency, 'NGN')
  assert.equal(ng.starterCreditsUsd, 15)
  assert.equal(ng.starterCredits, 23250)
  assert.equal(ng.starterCreditsFormatted, '₦23,250')
  assert.equal(ng.models['pi-1.0'].formatted, '₦155')
  assert.equal(ng.models['pi-1.5-turbo'].formatted, '₦465')
  assert.ok(COUNTRIES_CATALOG.length >= 20)
})
