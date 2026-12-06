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

export interface SearchableApiKey {
  id: string
  name: string
  keyPreview: string
  project?: string
  permissions?: string
}

/**
 * Filters API keys by search query across name, key preview, project, and permissions.
 */
export function filterApiKeys<T extends SearchableApiKey>(keys: T[], query: string): T[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return keys
  return keys.filter((key) => {
    const haystack = [key.name, key.keyPreview, key.project ?? '', key.permissions ?? '']
      .join(' ')
      .toLowerCase()
    return haystack.includes(normalized)
  })
}

export interface RequestPointBreakdown {
  total: number
  imageCount: number
  editAudioCount: number
}

/**
 * Splits a single chart point total into deterministic Image vs Edits & Audio counts
 * whose sum always equals total.
 */
export function computeRequestPointBreakdown(total: number): RequestPointBreakdown {
  const safeTotal = Math.max(0, Math.round(total))
  if (safeTotal === 0) {
    return { total: 0, imageCount: 0, editAudioCount: 0 }
  }
  const imageCount = Math.max(1, Math.round(safeTotal * 0.68))
  const clampedImage = Math.min(safeTotal, imageCount)
  const editAudioCount = safeTotal - clampedImage
  return {
    total: safeTotal,
    imageCount: clampedImage,
    editAudioCount,
  }
}

export interface UserOrganization {
  id: string
  name: string
  initial: string
  role: string
  accent: 'dark' | 'primary'
  isCustom?: boolean
  createdAt?: string
}

export function createOrganizationRecord(input: {
  name: string
  role?: string
  accent?: 'dark' | 'primary'
  existingIds?: string[]
}): { ok: true; organization: UserOrganization } | { ok: false; error: string } {
  const trimmedName = input.name.trim()
  if (trimmedName.length < 2 || trimmedName.length > 60) {
    return { ok: false, error: 'Organization name must be between 2 and 60 characters.' }
  }

  const baseSlug =
    trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'org'

  const existing = new Set(input.existingIds ?? [])
  let id = baseSlug
  let suffix = 2
  while (existing.has(id)) {
    id = `${baseSlug}-${suffix}`
    suffix += 1
  }

  const initial = trimmedName.charAt(0).toUpperCase() || 'O'
  const role = (input.role?.trim() || 'API organization').slice(0, 48)
  const accent: 'dark' | 'primary' = input.accent === 'primary' ? 'primary' : 'dark'

  return {
    ok: true,
    organization: {
      id,
      name: trimmedName,
      initial,
      role,
      accent,
      isCustom: true,
      createdAt: new Date().toISOString(),
    },
  }
}


