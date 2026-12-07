import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { sql } from '@/lib/db'
import { getAuthenticatedDeveloperId } from '@/lib/developer-auth'
import { checkRateLimit, getClientIp, verifyAndConsumeCaptchaToken } from '@/lib/security-utils'

function generateKey(prefix: string, length: number = 32): string {
  return `${prefix}_${crypto.randomBytes(length).toString('hex').slice(0, length)}`
}

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req.headers)
    const rate = checkRateLimit(`captcha-create-site:${clientIp}`, 6, 15 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Please try again in ${rate.retryAfterSec} seconds.` },
        { status: 429 }
      )
    }

    const { email, siteName, domain, captchaToken } = await req.json()

    if (!email || !siteName || !domain) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }

    // Require either an authenticated developer session or a valid single-use CAPTCHA token
    const authenticatedDevId = await getAuthenticatedDeveloperId(req)
    if (!authenticatedDevId) {
      const captchaCheck = verifyAndConsumeCaptchaToken(captchaToken)
      if (!captchaCheck.valid) {
        return NextResponse.json(
          { error: captchaCheck.reason || 'Please complete CAPTCHA verification first' },
          { status: 400 }
        )
      }
    }

    const emailStr = String(email).trim().toLowerCase()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailStr) || emailStr.length > 255) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
    }

    const safeSiteName = String(siteName).trim().slice(0, 120)
    const cleanDomain = String(domain)
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/^www\./, '')

    const domainRegex = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/
    if (!domainRegex.test(cleanDomain) && cleanDomain !== 'localhost') {
      return NextResponse.json({ error: 'Invalid domain name' }, { status: 400 })
    }

    const siteKey = generateKey('pic', 24)
    const secretKey = generateKey('pic', 32)
    const secretHash = crypto.createHash('sha256').update(secretKey).digest('hex')

    await sql`
      INSERT INTO captcha_sites (
        email,
        site_name,
        domain,
        site_key,
        secret_key,
        secret_hash,
        created_at
      ) VALUES (
        ${emailStr},
        ${safeSiteName},
        ${cleanDomain},
        ${siteKey},
        ${secretKey},
        ${secretHash},
        NOW()
      )
    `

    return NextResponse.json({
      success: true,
      siteKey,
      secretKey,
      domain: cleanDomain,
    })
  } catch (error) {
    console.error('CAPTCHA site creation error:', error)
    return NextResponse.json({ error: 'Failed to create site' }, { status: 500 })
  }
}
