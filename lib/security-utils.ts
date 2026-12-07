import { isIP } from 'net'
import { lookup } from 'dns/promises'
import { decodeCaptchaToken, isCaptchaTokenValid } from '@/lib/captcha-utils'

// Single-use CAPTCHA token replay cache (token -> expiration timestamp ms)
const consumedCaptchaTokens = new Map<string, number>()

// In-memory sliding-window rate limiter (key -> timestamps ms)
const rateLimitBuckets = new Map<string, number[]>()

const MAX_CACHE_ENTRIES = 5000

function pruneExpiredCaptchaTokens(nowMs: number) {
  if (consumedCaptchaTokens.size === 0) return
  for (const [token, expiresAt] of consumedCaptchaTokens.entries()) {
    if (expiresAt <= nowMs) {
      consumedCaptchaTokens.delete(token)
    }
  }
  if (consumedCaptchaTokens.size > MAX_CACHE_ENTRIES) {
    consumedCaptchaTokens.clear()
  }
}

/**
 * Validates a PicturaCAPTCHA token server-side and marks it consumed so it
 * cannot be replayed across multiple authentication or form requests.
 */
export function verifyAndConsumeCaptchaToken(
  token: unknown,
  nowMs: number = Date.now(),
  maxAgeMs: number = 5 * 60 * 1000
): { valid: boolean; reason?: string } {
  if (typeof token !== 'string' || !token.trim()) {
    return { valid: false, reason: 'CAPTCHA verification is required' }
  }

  const trimmed = token.trim()
  if (trimmed.length > 1024) {
    return { valid: false, reason: 'Invalid CAPTCHA token' }
  }

  pruneExpiredCaptchaTokens(nowMs)

  if (consumedCaptchaTokens.has(trimmed)) {
    return { valid: false, reason: 'CAPTCHA token has already been used. Please complete verification again.' }
  }

  const decoded = decodeCaptchaToken(trimmed)
  const check = isCaptchaTokenValid(decoded, nowMs, maxAgeMs)
  if (!check.valid || !decoded) {
    return { valid: false, reason: check.reason || 'CAPTCHA verification failed' }
  }

  // Require real interaction metadata on modern JSON tokens
  if (typeof decoded.steps === 'number' && decoded.steps < 1) {
    return { valid: false, reason: 'Incomplete CAPTCHA verification' }
  }

  consumedCaptchaTokens.set(trimmed, nowMs + maxAgeMs)
  return { valid: true }
}

/**
 * Resets in-memory replay and rate-limit stores (used by unit tests).
 */
export function resetSecurityStoresForTest() {
  consumedCaptchaTokens.clear()
  rateLimitBuckets.clear()
}

/**
 * Sliding-window rate limiter keyed by endpoint + client IP/identifier.
 */
export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now()
): { allowed: boolean; retryAfterSec: number } {
  const cutoff = nowMs - windowMs
  const existing = rateLimitBuckets.get(bucketKey) || []
  const active = existing.filter((ts) => ts > cutoff)

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? nowMs
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000))
    rateLimitBuckets.set(bucketKey, active)
    return { allowed: false, retryAfterSec }
  }

  active.push(nowMs)
  if (rateLimitBuckets.size > MAX_CACHE_ENTRIES) {
    rateLimitBuckets.clear()
  }
  rateLimitBuckets.set(bucketKey, active)
  return { allowed: true, retryAfterSec: 0 }
}

/**
 * Extracts best-effort client IP from standard proxy headers.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  const realIp = headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  return 'unknown'
}

/**
 * Computes Paystack credits strictly from verified NGN payment amount
 * so client-supplied credit values can never inflate account balances.
 */
export function computeCreditsFromNgnAmount(amountNgn: number): number | null {
  if (typeof amountNgn !== 'number' || !Number.isFinite(amountNgn)) return null
  const rounded = Math.floor(amountNgn)
  if (rounded < 100 || rounded > 5_000_000) return null
  return rounded
}

function ipv4ToLong(ip: string): number | null {
  const parts = ip.split('.')
  if (parts.length !== 4) return null
  let value = 0
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    const octet = Number(part)
    if (!Number.isInteger(octet) || octet < 0 || octet > 255) return null
    value = value * 256 + octet
  }
  return value >>> 0
}

export function isPrivateIpv4(ip: string): boolean {
  const long = ipv4ToLong(ip)
  if (long === null) return true
  const inRange = (start: string, end: string) =>
    long >= (ipv4ToLong(start) as number) && long <= (ipv4ToLong(end) as number)
  return (
    inRange('0.0.0.0', '0.255.255.255') ||
    inRange('10.0.0.0', '10.255.255.255') ||
    inRange('100.64.0.0', '100.127.255.255') ||
    inRange('127.0.0.0', '127.255.255.255') ||
    inRange('169.254.0.0', '169.254.255.255') ||
    inRange('172.16.0.0', '172.31.255.255') ||
    inRange('192.0.0.0', '192.0.0.255') ||
    inRange('192.168.0.0', '192.168.255.255') ||
    inRange('198.18.0.0', '198.19.255.255') ||
    long >= (ipv4ToLong('224.0.0.0') as number)
  )
}

export function isPrivateIpv6(ip: string): boolean {
  const h = ip.toLowerCase().replace(/^\[|\]$/g, '')
  if (h === '::1' || h === '::') return true
  if (h.startsWith('fe80')) return true
  if (h.startsWith('fc') || h.startsWith('fd')) return true
  const mapped = h.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/)
  if (mapped) return isPrivateIpv4(mapped[1])
  return false
}

export function isBlockedIpAddress(address: string): boolean {
  const family = isIP(address)
  if (family === 4) return isPrivateIpv4(address)
  if (family === 6) return isPrivateIpv6(address)
  return true
}

export function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (!h) return true
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === 'metadata.google.internal'
  ) {
    return true
  }
  if (isIP(h)) return isBlockedIpAddress(h)
  return false
}

/**
 * Validates that an outbound webhook/resource URL targets a public HTTP(S) host
 * and does not resolve to loopback, link-local, metadata, or private networks.
 */
export async function validatePublicWebhookUrl(
  rawUrl: string,
  options?: { resolveDns?: boolean; requireHttps?: boolean }
): Promise<{ valid: boolean; normalizedUrl?: string; reason?: string }> {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, reason: 'Webhook URL is required' }
  }

  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    return { valid: false, reason: 'Invalid webhook URL' }
  }

  const allowedProtocols = options?.requireHttps ? ['https:'] : ['https:', 'http:']
  if (!allowedProtocols.includes(parsed.protocol)) {
    return { valid: false, reason: 'Webhook URL must use HTTPS' }
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Webhook URL must not include embedded credentials' }
  }

  if (isBlockedHostname(parsed.hostname)) {
    return { valid: false, reason: 'Webhook URL cannot target localhost or private network addresses' }
  }

  if (options?.resolveDns !== false && !isIP(parsed.hostname)) {
    try {
      const resolved = await lookup(parsed.hostname, { all: true })
      if (resolved.length === 0 || resolved.some((r) => isBlockedIpAddress(r.address))) {
        return { valid: false, reason: 'Webhook URL resolves to a restricted network address' }
      }
    } catch {
      return { valid: false, reason: 'Webhook hostname could not be resolved' }
    }
  }

  return { valid: true, normalizedUrl: parsed.toString() }
}

/**
 * Escapes HTML special characters for safe interpolation inside HTML email templates.
 */
export function escapeHtml(input: unknown): string {
  const str = String(input ?? '')
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
