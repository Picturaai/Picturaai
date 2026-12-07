import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import { buildDeveloperSessionCookieOptions, DEVELOPER_SESSION_COOKIE } from '@/lib/developer-auth'

export async function POST(req: NextRequest) {
  try {
    const cookieToken = req.cookies.get(DEVELOPER_SESSION_COOKIE)?.value
    const authHeader = req.headers.get('authorization')
    const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null
    const token = cookieToken || headerToken

    if (token) {
      await sql`DELETE FROM developer_sessions WHERE session_token = ${token}`
    }

    const response = NextResponse.json({ success: true })
    response.cookies.set(DEVELOPER_SESSION_COOKIE, '', buildDeveloperSessionCookieOptions(req, 0))

    return response
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
