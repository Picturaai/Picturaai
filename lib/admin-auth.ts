import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { readJsonObject, uploadObject } from '@/lib/storage'

export type AdminRole = 'admin' | 'staff'

const ADMIN_COOKIE_NAME = 'pictura_admin_session'
const MAX_AGE_SECONDS = 60 * 60 * 12
const BOOTSTRAP_CREDENTIAL_KEY = 'admin/bootstrap-credential.json'

// Ephemeral in-memory signing secret fallback when ADMIN_AUTH_SECRET is not configured in env
const globalForSecret = globalThis as unknown as { __picturaAdminSecret?: string }

function getSecret(): string {
  const fromEnv = process.env.ADMIN_AUTH_SECRET || process.env.ADMIN_DASHBOARD_TOKEN || ''
  if (fromEnv.trim()) return fromEnv.trim()
  if (!globalForSecret.__picturaAdminSecret) {
    globalForSecret.__picturaAdminSecret = randomBytes(32).toString('hex')
  }
  return globalForSecret.__picturaAdminSecret
}

interface StoredBootstrapAdmin {
  email: string
  salt: string
  passwordHash: string
  claimedAt: string
}

function getEnvCredentials() {
  return {
    admin: {
      email: (process.env.ADMIN_LOGIN_EMAIL || '').toLowerCase().trim(),
      password: process.env.ADMIN_LOGIN_PASSWORD || '',
    },
    staff: {
      email: (process.env.STAFF_LOGIN_EMAIL || '').toLowerCase().trim(),
      password: process.env.STAFF_LOGIN_PASSWORD || '',
    },
  }
}

export function hasEnvAdminCredentials(): boolean {
  const creds = getEnvCredentials()
  return Boolean(creds.admin.email && creds.admin.password)
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex')
}

async function readBootstrapAdmin(): Promise<StoredBootstrapAdmin | null> {
  try {
    const data = await readJsonObject<StoredBootstrapAdmin>(BOOTSTRAP_CREDENTIAL_KEY)
    if (data && data.email && data.salt && data.passwordHash) {
      return data
    }
    return null
  } catch {
    return null
  }
}

export async function getAdminAuthStatus(): Promise<{
  configured: boolean
  needsBootstrap: boolean
  envConfigured: boolean
}> {
  const envConfigured = hasEnvAdminCredentials()
  if (envConfigured) {
    return { configured: true, needsBootstrap: false, envConfigured: true }
  }
  const claimed = await readBootstrapAdmin()
  return {
    configured: Boolean(claimed),
    needsBootstrap: !claimed,
    envConfigured: false,
  }
}

export async function claimFirstRunAdmin(
  email: string,
  password: string
): Promise<{ ok: true; email: string } | { ok: false; error: string; status: number }> {
  if (hasEnvAdminCredentials()) {
    return { ok: false, error: 'Admin credentials are already configured via environment.', status: 409 }
  }
  const existing = await readBootstrapAdmin()
  if (existing) {
    return { ok: false, error: 'Admin account has already been claimed. Please sign in.', status: 409 }
  }

  const normalizedEmail = email.toLowerCase().trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, error: 'Please enter a valid admin email address.', status: 400 }
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, error: 'Password must be between 8 and 128 characters.', status: 400 }
  }

  const salt = randomBytes(16).toString('hex')
  const passwordHash = hashPassword(password, salt)
  const record: StoredBootstrapAdmin = {
    email: normalizedEmail,
    salt,
    passwordHash,
    claimedAt: new Date().toISOString(),
  }

  await uploadObject(BOOTSTRAP_CREDENTIAL_KEY, JSON.stringify(record, null, 2), 'application/json')
  return { ok: true, email: normalizedEmail }
}

function sign(payload: string): string {
  return createHmac('sha256', getSecret()).update(payload).digest('hex')
}

export async function authenticateAdminUser(
  email: string,
  password: string
): Promise<{ role: AdminRole; email: string } | null> {
  const normalized = email.toLowerCase().trim()
  const creds = getEnvCredentials()

  // Configured env credentials always take precedence
  if (
    creds.admin.email &&
    creds.admin.password &&
    normalized === creds.admin.email &&
    timingSafeStringMatch(password, creds.admin.password)
  ) {
    return { role: 'admin', email: creds.admin.email }
  }

  if (
    creds.staff.email &&
    creds.staff.password &&
    normalized === creds.staff.email &&
    timingSafeStringMatch(password, creds.staff.password)
  ) {
    return { role: 'staff', email: creds.staff.email }
  }

  // Fallback to one-time claimed bootstrap admin only when env admin creds are unset
  if (!creds.admin.email || !creds.admin.password) {
    const claimed = await readBootstrapAdmin()
    if (claimed && normalized === claimed.email) {
      const candidateHash = hashPassword(password, claimed.salt)
      if (timingSafeStringMatch(candidateHash, claimed.passwordHash)) {
        return { role: 'admin', email: claimed.email }
      }
    }
  }

  return null
}

export async function createAdminSession(role: AdminRole, email: string, request?: Request) {
  const issuedAt = Date.now()
  const expiresAt = issuedAt + MAX_AGE_SECONDS * 1000
  const payload = `${role}|${email}|${issuedAt}|${expiresAt}`
  const token = `${payload}|${sign(payload)}`

  const proto = request?.headers.get('x-forwarded-proto') || ''
  const isHttps = proto === 'https' || process.env.NODE_ENV === 'production'

  const cookieStore = await cookies()
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    ...(isHttps ? { partitioned: true } : {}),
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function clearAdminSession() {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_COOKIE_NAME)
}

function verifyTokenValue(raw: string): { role: AdminRole; email: string } | null {
  const parts = raw.split('|')
  if (parts.length !== 5) return null
  const [role, email, issuedAt, expiresAt, sig] = parts
  if (role !== 'admin' && role !== 'staff') return null

  const payload = `${role}|${email}|${issuedAt}|${expiresAt}`
  const expectedSig = sign(payload)
  if (!timingSafeStringMatch(sig, expectedSig)) return null

  if (Number(expiresAt) < Date.now()) return null
  return { role, email }
}

export async function getAdminSession(): Promise<{ role: AdminRole; email: string } | null> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(ADMIN_COOKIE_NAME)?.value
  if (!raw) return null
  return verifyTokenValue(raw)
}

export async function requireAdminSession(minRole: AdminRole = 'staff') {
  const session = await getAdminSession()
  if (!session) return null
  if (minRole === 'admin' && session.role !== 'admin') return null
  return session
}

export function isAdminAuthConfigured() {
  return hasEnvAdminCredentials()
}

export function getAdminSessionFromRequest(request: Request): { role: AdminRole; email: string } | null {
  const cookieHeader = request.headers.get('cookie') || ''
  const rawCookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_COOKIE_NAME}=`))

  if (!rawCookie) return null
  const rawValue = decodeURIComponent(rawCookie.slice(`${ADMIN_COOKIE_NAME}=`.length))
  return verifyTokenValue(rawValue)
}

export function verifySameOriginRequest(request: Request): boolean {
  const requestedWith = request.headers.get('x-requested-with')
  if (requestedWith === 'XMLHttpRequest' || requestedWith === 'PicturaAdmin') {
    return true
  }
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
  if (!host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}
