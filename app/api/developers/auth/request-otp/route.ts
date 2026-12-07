import { NextRequest, NextResponse } from 'next/server'
import { sendOTPEmail, generateOTP, hashPassword } from '@/lib/email'
import { sql } from '@/lib/db'
import { checkRateLimit, getClientIp, verifyAndConsumeCaptchaToken } from '@/lib/security-utils'

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers)
    const rate = checkRateLimit(`dev-otp:${clientIp}`, 6, 15 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many verification requests. Please try again in ${rate.retryAfterSec} seconds.` },
        { status: 429 }
      )
    }

    const {
      fullName,
      email,
      password,
      country,
      currency,
      phoneNumber,
      referralSource,
      promoCode,
      captchaToken,
    } = await request.json()

    if (!fullName || !email || !password) {
      return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 })
    }

    if (typeof password !== 'string' || password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    // Server-side CAPTCHA verification with replay protection
    const captchaCheck = verifyAndConsumeCaptchaToken(captchaToken)
    if (!captchaCheck.valid) {
      return NextResponse.json(
        { error: captchaCheck.reason || 'Please complete the security verification' },
        { status: 400 }
      )
    }

    const emailLower = String(email).toLowerCase().trim()

    // Check if developer already exists
    const existing = await sql`
      SELECT id FROM developers WHERE email = ${emailLower}
    `

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in instead.' },
        { status: 400 }
      )
    }

    const otp = generateOTP()
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000)
    const hashedPassword = hashPassword(password)

    try {
      await sql`
        INSERT INTO otp_verification (
          email, full_name, password_hash, country_code, currency, phone,
          referral_source, promo_code, otp_code, expires_at, verified
        ) VALUES (
          ${emailLower}, ${fullName}, ${hashedPassword}, ${country || 'US'},
          ${currency || 'USD'}, ${phoneNumber || null}, ${referralSource || null},
          ${promoCode ? String(promoCode).toUpperCase() : null}, ${otp}, ${otpExpiry}, false
        )
        ON CONFLICT (email) DO UPDATE SET
          full_name = ${fullName},
          password_hash = ${hashedPassword},
          country_code = ${country || 'US'},
          currency = ${currency || 'USD'},
          phone = ${phoneNumber || null},
          referral_source = ${referralSource || null},
          promo_code = ${promoCode ? String(promoCode).toUpperCase() : null},
          otp_code = ${otp},
          expires_at = ${otpExpiry},
          verified = false
      `
    } catch (error) {
      console.error('OTP record write failed:', error)
      return NextResponse.json({ error: 'Database error. Please try again.' }, { status: 500 })
    }

    const emailResult = await sendOTPEmail(emailLower, String(fullName).split(' ')[0], otp)

    if (!emailResult.success) {
      return NextResponse.json({ error: 'Failed to send verification email. Please try again.' }, { status: 500 })
    }

    return NextResponse.json({ success: true, message: 'Verification code sent to your email' })
  } catch (error) {
    console.error('Request OTP error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
