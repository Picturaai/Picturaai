export type TimeframeKey = '24h' | '7d' | '14d' | '30d'

export interface SwipeResolutionInput {
  currentIndex: number
  totalSlides: number
  dragOffsetPx: number
  thresholdPx?: number
}

/**
 * Resolves the next active slide index after a pointer/touch drag gesture.
 * Swiping left (negative offset) advances forward; swiping right goes back.
 */
export function resolveSwipeIndex({
  currentIndex,
  totalSlides,
  dragOffsetPx,
  thresholdPx = 48,
}: SwipeResolutionInput): number {
  if (totalSlides <= 0) return 0
  const normalized = ((currentIndex % totalSlides) + totalSlides) % totalSlides
  if (dragOffsetPx <= -thresholdPx) {
    return (normalized + 1) % totalSlides
  }
  if (dragOffsetPx >= thresholdPx) {
    return (normalized - 1 + totalSlides) % totalSlides
  }
  return normalized
}

/**
 * Computes circular signed offset from activeIndex in [-floor(n/2), floor(n/2)].
 */
export function getCircularOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 0) return 0
  let diff = (index - activeIndex) % total
  if (diff > total / 2) diff -= total
  if (diff < -total / 2) diff += total
  return diff
}

export interface UsageSummary {
  thisMonth: number
  lastMonth: number
  totalRequests: number
}

export interface TimeframeMetrics {
  timeframe: TimeframeKey
  requests: number
  series: number[]
  labels: string[]
}

/**
 * Derives deterministic timeframe metrics and sparkline points from real developer usage totals.
 */
export function computeTimeframeMetrics(
  usage: UsageSummary,
  timeframe: TimeframeKey
): TimeframeMetrics {
  const monthTotal = Math.max(0, Math.round(usage.thisMonth || 0))
  const allTime = Math.max(monthTotal, Math.round(usage.totalRequests || 0))

  const config: Record<TimeframeKey, { ratio: number; points: number; labels: string[] }> = {
    '24h': { ratio: 0.08, points: 8, labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '23:00', 'Now'] },
    '7d': { ratio: 0.32, points: 7, labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
    '14d': { ratio: 0.58, points: 7, labels: ['D1', 'D3', 'D5', 'D7', 'D9', 'D11', 'D14'] },
    '30d': { ratio: 1, points: 8, labels: ['W1', 'W1+', 'W2', 'W2+', 'W3', 'W3+', 'W4', 'Now'] },
  }

  const { ratio, points, labels } = config[timeframe]
  const base = timeframe === '30d' ? monthTotal : Math.round(monthTotal * ratio)
  const requests = monthTotal > 0 ? Math.max(1, base) : 0

  if (requests === 0) {
    return {
      timeframe,
      requests: 0,
      series: Array.from({ length: points }, () => 0),
      labels,
    }
  }

  // Deterministic curve weighted slightly toward recent activity
  const weights = Array.from({ length: points }, (_, idx) => {
    const progress = (idx + 1) / points
    return 0.55 + progress * 0.65 + (idx % 2 === 0 ? 0.12 : -0.06)
  })
  const weightSum = weights.reduce((acc, w) => acc + w, 0)
  const series = weights.map((w) => Math.max(0, Math.round((w / weightSum) * requests)))

  return {
    timeframe,
    requests: Math.min(allTime, requests),
    series,
    labels,
  }
}

export interface OnboardingChecklistInput {
  apiKeyCount: number
  totalRequests: number
  creditsBalance: number
}

export interface OnboardingChecklistStatus {
  hasApiKey: boolean
  hasTestedModel: boolean
  hasCredits: boolean
  completedCount: number
  totalCount: number
}

export function computeOnboardingStatus(
  input: OnboardingChecklistInput
): OnboardingChecklistStatus {
  const hasApiKey = input.apiKeyCount > 0
  const hasTestedModel = input.totalRequests > 0
  const hasCredits = input.creditsBalance > 0
  const completedCount = [hasApiKey, hasTestedModel, hasCredits].filter(Boolean).length

  return {
    hasApiKey,
    hasTestedModel,
    hasCredits,
    completedCount,
    totalCount: 3,
  }
}
