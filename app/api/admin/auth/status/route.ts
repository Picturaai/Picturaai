import { NextResponse } from 'next/server'
import { getAdminAuthStatus, getAdminSession } from '@/lib/admin-auth'

export async function GET() {
  const [status, session] = await Promise.all([getAdminAuthStatus(), getAdminSession()])
  return NextResponse.json({
    ...status,
    authenticated: Boolean(session),
    role: session?.role ?? null,
    email: session?.email ?? null,
  })
}
