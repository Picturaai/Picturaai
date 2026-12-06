import { NextResponse } from 'next/server'
import {
  claimFirstRunAdmin,
  createAdminSession,
  verifySameOriginRequest,
} from '@/lib/admin-auth'

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  }

  try {
    const body = await request.json().catch(() => null)
    const email = typeof body?.email === 'string' ? body.email : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    const result = await claimFirstRunAdmin(email, password)
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    await createAdminSession('admin', result.email, request)
    return NextResponse.json({ success: true, role: 'admin', email: result.email })
  } catch (error) {
    console.error('[AdminAuth] bootstrap error:', error)
    return NextResponse.json({ error: 'Failed to set up admin account' }, { status: 500 })
  }
}
