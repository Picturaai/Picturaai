import { NextRequest } from 'next/server'
import {
  API_V1_LOCAL_PRICES,
  API_V1_MODELS,
  API_V1_MODEL_LOCAL_PRICES,
  MODEL_PRICES_USD,
  STARTER_CREDITS_USD,
  apiV1Json,
  apiV1OptionsResponse,
} from '@/lib/api-v1-utils'
import {
  buildLocalizedPricingPayload,
  formatLocalAmount,
  getModelLocalPrice,
  getModelNgnPrice,
  resolveCountryFromHeaders,
} from '@/lib/pricing'

export async function OPTIONS() {
  return apiV1OptionsResponse()
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const explicitCountry = searchParams.get('country')
  const { profile } = resolveCountryFromHeaders(request.headers, explicitCountry)
  const localized = buildLocalizedPricingPayload(profile)

  const modelsWithLocalizedPricing = API_V1_MODELS.map((model) => {
    const localPrice = getModelLocalPrice(model.id, profile.currency, 1)
    return {
      ...model,
      price_ngn: getModelNgnPrice(model.id),
      price_usd: model.priceUsd,
      price_local: localPrice,
      price_formatted: formatLocalAmount(localPrice, profile.currency),
      currency: profile.currency,
    }
  })

  return apiV1Json({
    success: true,
    country: localized.country,
    country_code: localized.countryCode,
    currency: localized.currency,
    models: modelsWithLocalizedPricing,
    data: {
      models: modelsWithLocalizedPricing,
    },
    pricing: {
      starter_credits_usd: STARTER_CREDITS_USD,
      starter_credits_local: localized.starterCredits,
      starter_credits_formatted: localized.starterCreditsFormatted,
      per_model_usd: MODEL_PRICES_USD,
      per_model_local: API_V1_MODEL_LOCAL_PRICES,
      local_prices: API_V1_LOCAL_PRICES,
    },
  })
}
