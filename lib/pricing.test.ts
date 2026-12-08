import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COUNTRIES_CATALOG,
  MODEL_PRICES_NGN,
  MODEL_PRICES_USD,
  STARTER_CREDITS_USD,
  buildLocalizedPricingPayload,
  formatLocalAmount,
  getCountryByCode,
  getModelLocalPrice,
  getModelNgnPrice,
  getModelPriceFormatted,
  getStarterCreditsFormatted,
  getStarterCreditsLocal,
  resolveCountryFromHeaders,
  resolveCountryFromTimezone,
} from './pricing'

test('STARTER_CREDITS_USD is $15 and core model prices match exact NGN rates (₦1, ₦3, ₦5)', () => {
  assert.equal(STARTER_CREDITS_USD, 15)
  assert.equal(MODEL_PRICES_NGN['pi-1.0'], 1)
  assert.equal(MODEL_PRICES_NGN['pi-1.5-turbo'], 3)
  assert.equal(MODEL_PRICES_NGN['picturasound-v1'], 5)
  assert.equal(MODEL_PRICES_NGN['s3-pro'], 5)
  assert.equal(getModelNgnPrice('pi-1.0'), 1)
  assert.equal(getModelNgnPrice('pi-1.5-turbo'), 3)
  assert.equal(getModelNgnPrice('picturasound-v1'), 5)
  assert.equal(getModelNgnPrice('s3-pro'), 5)
  assert.ok(MODEL_PRICES_USD['pi-1.0'] > 0)
  assert.ok(MODEL_PRICES_USD['pi-1.5-turbo'] > MODEL_PRICES_USD['pi-1.0'])
  assert.ok(MODEL_PRICES_USD['picturasound-v1'] > MODEL_PRICES_USD['pi-1.5-turbo'])
})

test('NGN and USD conversions are exact and sub-cent currencies never round to $0.00', () => {
  // Nigeria (exact integer Naira pricing)
  assert.equal(getStarterCreditsLocal('NGN'), 23250)
  assert.equal(getStarterCreditsFormatted('NGN'), '₦23,250')
  assert.equal(getModelLocalPrice('pi-1.0', 'NGN'), 1)
  assert.equal(getModelLocalPrice('pi-1.5-turbo', 'NGN'), 3)
  assert.equal(getModelLocalPrice('picturasound-v1', 'NGN'), 5)
  assert.equal(getModelLocalPrice('s3-pro', 'NGN'), 5)
  assert.equal(getModelPriceFormatted('pi-1.0', 'NGN'), '₦1')
  assert.equal(getModelPriceFormatted('pi-1.5-turbo', 'NGN'), '₦3')
  assert.equal(getModelPriceFormatted('picturasound-v1', 'NGN'), '₦5')

  // USD ($15 starter credits, accurate non-zero 4-decimal sub-cent rates)
  assert.equal(getStarterCreditsLocal('USD'), 15)
  assert.equal(getStarterCreditsFormatted('USD'), '$15')
  assert.equal(getModelPriceFormatted('pi-1.0', 'USD'), '$0.0006')
  assert.equal(getModelPriceFormatted('pi-1.5-turbo', 'USD'), '$0.0019')
  assert.equal(getModelPriceFormatted('picturasound-v1', 'USD'), '$0.0032')
  assert.notEqual(getModelPriceFormatted('pi-1.0', 'USD'), '$0.00')
})

test('international currency conversions maintain accurate proportionality', () => {
  assert.equal(getStarterCreditsLocal('GBP'), 11.85)
  assert.equal(getStarterCreditsFormatted('GBP'), '£11.85')
  assert.equal(getModelPriceFormatted('pi-1.0', 'GBP'), '£0.0005')
  assert.equal(getModelPriceFormatted('pi-1.5-turbo', 'GBP'), '£0.0015')
  assert.equal(getModelPriceFormatted('picturasound-v1', 'GBP'), '£0.0025')

  assert.equal(getStarterCreditsLocal('EUR'), 13.8)
  assert.equal(getStarterCreditsFormatted('EUR'), '€13.80')
  assert.equal(getModelPriceFormatted('pi-1.0', 'EUR'), '€0.0006')
  assert.equal(getModelPriceFormatted('pi-1.5-turbo', 'EUR'), '€0.0018')
  assert.equal(getModelPriceFormatted('picturasound-v1', 'EUR'), '€0.0030')

  assert.equal(getStarterCreditsLocal('INR'), 1260)
  assert.equal(getStarterCreditsFormatted('INR'), '₹1,260')
  assert.equal(getStarterCreditsLocal('KES'), 1935)
  assert.equal(getStarterCreditsLocal('GHS'), 232.5)
  assert.equal(getStarterCreditsLocal('JPY'), 2280)
  assert.equal(formatLocalAmount(0.5, 'NGN'), '₦0.50')
})

test('resolveCountryFromHeaders and resolveCountryFromTimezone detect visitor country automatically', () => {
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

  assert.equal(resolveCountryFromTimezone('Africa/Lagos'), 'NG')
  assert.equal(resolveCountryFromTimezone('Europe/London'), 'GB')
  assert.equal(resolveCountryFromTimezone('America/New_York'), 'US')
  assert.equal(resolveCountryFromTimezone('Unknown/Zone'), null)
})

test('buildLocalizedPricingPayload includes exact formatted NGN model prices and starter credits', () => {
  const ng = buildLocalizedPricingPayload(getCountryByCode('NG'))
  assert.equal(ng.country, 'Nigeria')
  assert.equal(ng.currency, 'NGN')
  assert.equal(ng.starterCreditsUsd, 15)
  assert.equal(ng.starterCredits, 23250)
  assert.equal(ng.starterCreditsFormatted, '₦23,250')
  assert.equal(ng.models['pi-1.0'].formatted, '₦1')
  assert.equal(ng.models['pi-1.5-turbo'].formatted, '₦3')
  assert.equal(ng.models['picturasound-v1'].formatted, '₦5')
  assert.equal(ng.models['s3-pro'].formatted, '₦5')
  assert.equal(ng.utilities.upscale.formatted, '₦1')
  assert.ok(COUNTRIES_CATALOG.length >= 20)
})
