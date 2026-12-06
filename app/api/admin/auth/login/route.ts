import { NextResponse } from 'next/server'
import {
  authenticateAdminUser,
  createAdminSession,
  getAdminAuthStatus,
  verifySameOriginRequest,
} from '@/lib/admin-auth'

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  }

  const status = await getAdminAuthStatus()
  if (!status.configured) {
    return NextResponse.json(
      { error: 'Admin account not yet configured. Complete first-run setup first.' },
      { status: 400 }
    )
  }

  try {
    const body = await request.json()
    const email = typeof body.email === 'string' ? body.email : ''
    const password = typeof body.password === 'string' ? body.password : ''

    const user = await authenticateAdminUser(email, password)
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    await createAdminSession(user.role, user.email, request)
    return NextResponse.json({ success: true, role: user.role, email: user.email })
  } catch (error) {
    console.error('[AdminAuth] login error:', error)
    return NextResponse.json({ error: 'Failed to login' }, { status: 500 })
  }
}
