import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { getDb } from '@/lib/db'
import { decodeCaptchaToken, isCaptchaTokenValid } from '@/lib/captcha-utils'

function corsHeaders(origin: string | null) {
  return {
    'access-control-allow-origin': origin || '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  }
}

function parseHostname(input: string | null): string | null {
  if (!input) return null
  try {
    return new URL(input).hostname.toLowerCase()
  } catch {
    return input.toLowerCase().replace(/^https?:\/\//, '').split('/')[0]
  }
}

function domainMatches(allowedDomainRaw: string, requestOrigin: string | null, referer: string | null): boolean {
  if (!allowedDomainRaw || allowedDomainRaw === '*') return true

  const requestHost = parseHostname(requestOrigin) || parseHostname(referer)
  if (!requestHost || requestHost === 'localhost' || requestHost === '127.0.0.1') return true

  const allowedDomains = allowedDomainRaw
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean)
    .map((d) => d.replace(/^https?:\/\//, '').replace(/\/$/, ''))

  if (allowedDomains.length === 0) return true

  return allowedDomains.some((allowed) => requestHost === allowed || requestHost.endsWith(`.${allowed}`))
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req.headers.get('origin')) })
}

const verifiedTokenReplayCache = new Map<string, number>()

function checkAndConsumeReplay(token: string, nowMs: number = Date.now()): boolean {
  for (const [k, exp] of verifiedTokenReplayCache.entries()) {
    if (exp <= nowMs) verifiedTokenReplayCache.delete(k)
  }
  if (verifiedTokenReplayCache.has(token)) return false
  if (verifiedTokenReplayCache.size > 5000) verifiedTokenReplayCache.clear()
  verifiedTokenReplayCache.set(token, nowMs + 5 * 60 * 1000)
  return true
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin')
  const referer = req.headers.get('referer')
  const headers = corsHeaders(origin)

  try {
    const contentType = req.headers.get('content-type') || ''
    let body: Record<string, unknown> = {}
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const form = await req.formData()
      body = Object.fromEntries(form.entries())
    } else {
      body = await req.json()
    }

    const rawToken =
      typeof body?.token === 'string'
        ? body.token
        : typeof body?.response === 'string'
          ? body.response
          : typeof body?.['pictura-captcha-response'] === 'string'
            ? body['pictura-captcha-response']
            : ''
    const rawSecret =
      typeof body?.secret === 'string'
        ? body.secret
        : typeof body?.secretKey === 'string'
          ? body.secretKey
          : ''
    const token = rawToken.trim()
    const secret = rawSecret.trim()

    if (!token || !secret) {
      return NextResponse.json(
        { success: false, error: 'Token and secret are required' },
        { status: 400, headers }
      )
    }

    const decoded = decodeCaptchaToken(token)
    const tokenCheck = isCaptchaTokenValid(decoded)

    // Allow sandbox/demo testing cleanly without requiring a DB secret row
    if (secret === 'demo' || secret.startsWith('pic_demo_')) {
      if (!tokenCheck.valid || !decoded) {
        return NextResponse.json(
          { success: false, error: tokenCheck.reason || 'Invalid token' },
          { status: 400, headers }
        )
      }
      if (!checkAndConsumeReplay(`demo:${token}`)) {
        return NextResponse.json(
          { success: false, error: 'already-used' },
          { status: 400, headers }
        )
      }
      return NextResponse.json(
        {
          success: true,
          hostname: parseHostname(origin) || parseHostname(referer) || 'demo',
          challenge_ts: new Date(decoded.t as number).toISOString(),
          interactions: decoded.i || 1,
          steps_completed: decoded.steps || 1,
          demo: true,
        },
        { headers }
      )
    }

    const sql = getDb()
    const secretHash = crypto.createHash('sha256').update(secret).digest('hex')

    try {
      await sql`
        CREATE TABLE IF NOT EXISTS captcha_sites (
          id SERIAL PRIMARY KEY,
          developer_id INTEGER,
          email VARCHAR(255),
          site_name VARCHAR(255) NOT NULL,
          domain VARCHAR(255) NOT NULL,
          site_key VARCHAR(64) UNIQUE NOT NULL,
          secret_key VARCHAR(64),
          secret_hash VARCHAR(64) NOT NULL,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          challenges_solved INTEGER DEFAULT 0,
          challenges_failed INTEGER DEFAULT 0
        )
      `
    } catch (tableError) {
      console.error('CAPTCHA sites table check failed:', tableError)
    }

    let site
    try {
      site = await sql`
        SELECT id, domain, is_active FROM captcha_sites
        WHERE secret_key = ${secret} OR secret_hash = ${secretHash}
      `
    } catch {
      site = await sql`
        SELECT id, domain, is_active FROM captcha_sites
        WHERE secret_hash = ${secretHash}
      `
    }

    if (site.length === 0) {
      return NextResponse.json({ success: false, error: 'Invalid secret key' }, { status: 401, headers })
    }

    if (!site[0].is_active) {
      return NextResponse.json({ success: false, error: 'This CAPTCHA site is inactive' }, { status: 403, headers })
    }

    if (!domainMatches(site[0].domain, origin, referer)) {
      return NextResponse.json({ success: false, error: 'Domain mismatch for this CAPTCHA secret' }, { status: 403, headers })
    }

    if (!tokenCheck.valid || !decoded) {
      await sql`
        UPDATE captcha_sites
        SET challenges_failed = COALESCE(challenges_failed, 0) + 1
        WHERE id = ${site[0].id}
      `
      return NextResponse.json(
        { success: false, error: tokenCheck.reason || 'Verification failed' },
        { status: 400, headers }
      )
    }

    if (!checkAndConsumeReplay(`site:${site[0].id}:${token}`)) {
      return NextResponse.json(
        { success: false, error: 'already-used' },
        { status: 400, headers }
      )
    }

    await sql`
      UPDATE captcha_sites
      SET challenges_solved = COALESCE(challenges_solved, 0) + 1
      WHERE id = ${site[0].id}
    `

    return NextResponse.json(
      {
        success: true,
        hostname: site[0].domain,
        challenge_ts: new Date(decoded.t as number).toISOString(),
        interactions: decoded.i || 0,
        steps_completed: decoded.steps || 1,
      },
      { headers }
    )
  } catch (error) {
    console.error('CAPTCHA verification error:', error)
    return NextResponse.json({ success: false, error: 'Verification failed' }, { status: 500, headers })
  }
}
