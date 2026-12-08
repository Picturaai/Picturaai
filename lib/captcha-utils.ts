export interface CaptchaTokenPayload {
  t: number
  s: string
  v: boolean
  i: number
  steps: number
  r: string
}

/**
 * Generate a deterministically unique array of option strings containing the exact numeric answer.
 */
export function generateUniqueNumericOptions(answer: number, total = 4): string[] {
  const seen = new Set<number>([answer])
  const offsets = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10]
  // Deterministic-friendly shuffle using Math.random when available
  const pool = [...offsets].sort(() => Math.random() - 0.5)

  for (const delta of pool) {
    if (seen.size >= total) break
    const candidate = answer + delta
    if (candidate > 0 && !seen.has(candidate)) {
      seen.add(candidate)
    }
  }

  let fallback = answer + 1
  while (seen.size < total) {
    if (!seen.has(fallback)) seen.add(fallback)
    fallback += 1
  }

  return Array.from(seen)
    .map(String)
    .sort(() => Math.random() - 0.5)
}

/**
 * Encode a CAPTCHA verification payload to base64 token string.
 */
export function encodeCaptchaToken(payload: CaptchaTokenPayload): string {
  const json = JSON.stringify(payload)
  if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
    return window.btoa(json)
  }
  return Buffer.from(json, 'utf-8').toString('base64')
}

/**
 * Decode a CAPTCHA verification token string (supports base64 JSON and legacy pictura_*_verified).
 */
export function decodeCaptchaToken(token: string): Partial<CaptchaTokenPayload> | null {
  if (!token || typeof token !== 'string') return null

  try {
    const raw =
      typeof window !== 'undefined' && typeof window.atob === 'function'
        ? window.atob(token)
        : Buffer.from(token, 'base64').toString('utf-8')
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      return parsed
    }
  } catch {
    if (token.startsWith('pictura_') && token.endsWith('_verified')) {
      const parts = token.split('_')
      const timestamp = Number.parseInt(parts[1] || '', 10)
      return {
        t: timestamp,
        s: parts[2] || 'demo',
        v: true,
        steps: 1,
        i: 1,
      }
    }
  }

  return null
}

/**
 * Validate decoded CAPTCHA token structure and expiration window.
 */
export function isCaptchaTokenValid(
  decoded: Partial<CaptchaTokenPayload> | null,
  nowMs: number = Date.now(),
  maxAgeMs: number = 5 * 60 * 1000
): { valid: boolean; reason?: string } {
  if (!decoded || typeof decoded.t !== 'number' || !Number.isFinite(decoded.t)) {
    return { valid: false, reason: 'Invalid token format' }
  }
  if (!decoded.v) {
    return { valid: false, reason: 'Verification not completed' }
  }
  if (typeof decoded.steps === 'number' && decoded.steps < 1) {
    return { valid: false, reason: 'Incomplete CAPTCHA verification' }
  }
  const age = nowMs - decoded.t
  if (age < -30_000) {
    return { valid: false, reason: 'Invalid token timestamp' }
  }
  if (age > maxAgeMs) {
    return { valid: false, reason: 'Token expired' }
  }
  return { valid: true }
}

/**
 * Check whether a selected image ID set exactly matches the target ID set.
 */
export function isImageSelectionCorrect(selectedIds: string[], targetIds: string[]): boolean {
  if (selectedIds.length !== targetIds.length) return false
  const targetSet = new Set(targetIds)
  const uniqueSelected = new Set(selectedIds)
  if (uniqueSelected.size !== targetSet.size) return false
  for (const id of uniqueSelected) {
    if (!targetSet.has(id)) return false
  }
  return true
}
