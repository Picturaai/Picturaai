import { NextRequest, NextResponse } from 'next/server'
import { sendCaptchaWelcomeEmail } from '@/lib/email'
import { sql } from '@/lib/db'
import { buildDeveloperSessionCookieOptions, requireDeveloperSession } from '@/lib/developer-auth'

export async function POST(request: NextRequest) {
  try {
    // Require a verified server-side developer session — never trust client-supplied developerId
    const session = await requireDeveloperSession(request)
    if (!session.ok) return session.response

    const developers = await sql`
      SELECT id, name, full_name, email FROM developers WHERE id = ${session.developerId}
    `

    if (developers.length === 0) {
      return NextResponse.json({ error: 'Developer not found' }, { status: 404 })
    }

    const developer = developers[0]
    const displayName = developer.full_name || developer.name || 'Developer'

    // Send welcome email to CAPTCHA (async, don't block response)
    sendCaptchaWelcomeEmail(developer.email, displayName).catch((err) => {
      console.error('Failed to send CAPTCHA welcome email:', err)
    })

    const response = NextResponse.json({
      success: true,
      developer: {
        id: developer.id,
        name: displayName,
        email: developer.email,
      },
    })

    response.cookies.set(
      'captcha_session',
      JSON.stringify({
        developerId: developer.id,
        connectedAt: new Date().toISOString(),
      }),
      buildDeveloperSessionCookieOptions(request)
    )

    return response
  } catch (error) {
    console.error('CAPTCHA auth sync error:', error)
    return NextResponse.json({ error: 'Failed to sync account' }, { status: 500 })
  }
}
