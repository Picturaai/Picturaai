import { MODEL_PRICES_NGN } from '@/lib/pricing'

// Placeholder: owner must confirm pricing before enabling the provider key.
// Credits use the same numeric unit as the existing video model.
export const LIP_SYNC_CREDIT_COST = MODEL_PRICES_NGN['picturagen-v2.5']
export const LIP_SYNC_MAX_SECONDS = 30
export const LIP_SYNC_MAX_BYTES = 4_000_000
export const LIP_SYNC_MODEL = 'fal-ai/kling-video/ai-avatar/v2/standard'

export type LipSyncStatus = 'submitting' | 'queued' | 'processing' | 'completed' | 'failed' | 'unknown'
export interface LipSyncJob {
  id: string
  status: LipSyncStatus
  url?: string
  error?: string
  credits: number
}
