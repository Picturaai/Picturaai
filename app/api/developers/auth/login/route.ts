import { NextRequest, NextResponse } from 'next/server'
import { hashPassword, verifyPassword, generateToken } from '@/lib/email'
import { sql } from '@/lib/db'
import { buildDeveloperSessionCookieOptions, DEVELOPER_SESSION_COOKIE } from '@/lib/developer-auth'
import { checkRateLimit, getClientIp, verifyAndConsumeCaptchaToken } from '@/lib/security-utils'

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.'

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req.headers)
    const rate = checkRateLimit(`dev-login:${clientIp}`, 12, 15 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many sign-in attempts. Please wait ${rate.retryAfterSec} seconds and try again.` },
        { status: 429 }
      )
    }

    const body = await req.json()
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    const captchaToken = body?.captchaToken

    if (!email || !password) {
      return NextResponse.json({ error: 'Please enter both email and password' }, { status: 400 })
    }

    // Server-side CAPTCHA validation with single-use replay protection
    const captchaCheck = verifyAndConsumeCaptchaToken(captchaToken)
    if (!captchaCheck.valid) {
      return NextResponse.json(
        { error: captchaCheck.reason || 'Please complete the security verification' },
        { status: 400 }
      )
    }

    const developers = await sql`
      SELECT id, email, password_hash, full_name, name, credits_balance, currency
      FROM developers
      WHERE email = ${email}
    `

    // Return uniform error message to prevent account enumeration
    if (developers.length === 0) {
      return NextResponse.json({ error: INVALID_CREDENTIALS_MESSAGE }, { status: 401 })
    }

    const developer = developers[0]
    if (!developer.password_hash) {
      return NextResponse.json({ error: INVALID_CREDENTIALS_MESSAGE }, { status: 401 })
    }

    const passwordMatch = verifyPassword(password, developer.password_hash)
    if (!passwordMatch) {
      return NextResponse.json({ error: INVALID_CREDENTIALS_MESSAGE }, { status: 401 })
    }

    // Opportunistically upgrade legacy SHA-256 hashes to salted scrypt on successful login
    if (typeof developer.password_hash === 'string' && !developer.password_hash.startsWith('scrypt$')) {
      const upgradedHash = hashPassword(password)
      await sql`UPDATE developers SET password_hash = ${upgradedHash} WHERE id = ${developer.id}`.catch(() => {})
    }

    const token = generateToken(32)
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30)

    await sql`
      INSERT INTO developer_sessions (developer_id, session_token, expires_at)
      VALUES (${developer.id}, ${token}, ${expiresAt.toISOString()})
    `

    await sql`UPDATE developers SET last_login = NOW() WHERE id = ${developer.id}`

    const response = NextResponse.json({
      success: true,
      token,
      developer: {
        id: developer.id,
        email: developer.email,
        name: developer.full_name || developer.name,
        creditsBalance: parseFloat(developer.credits_balance) || 0,
        currency: developer.currency || 'USD',
      },
    })

    response.cookies.set(DEVELOPER_SESSION_COOKIE, token, buildDeveloperSessionCookieOptions(req))

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
