import {
  API_V1_LOCAL_PRICES,
  API_V1_MODELS,
  COST_PER_IMAGE_USD,
  apiV1Json,
  apiV1OptionsResponse,
} from '@/lib/api-v1-utils'

export async function OPTIONS() {
  return apiV1OptionsResponse()
}

export async function GET() {
  return apiV1Json({
    success: true,
    models: API_V1_MODELS,
    data: {
      models: API_V1_MODELS,
    },
    pricing: {
      per_image_usd: COST_PER_IMAGE_USD,
      local_prices: API_V1_LOCAL_PRICES,
    },
  })
}
