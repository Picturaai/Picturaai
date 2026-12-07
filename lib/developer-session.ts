import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { sql } from '@/lib/db'

export interface AuthenticatedDeveloper {
  id: string
  name: string
  email: string
  credits: number
  currency: string
}

export async function getAuthenticatedDeveloper(
  request: NextRequest
): Promise<AuthenticatedDeveloper | null> {
  try {
    const cookieStore = await cookies()
    let sessionToken = cookieStore.get('pictura_session')?.value

    if (!sessionToken) {
      const authHeader = request.headers.get('authorization')
      if (authHeader?.startsWith('Bearer ')) {
        sessionToken = authHeader.substring(7).trim()
      }
    }

    if (!sessionToken) return null

    const sessions = await sql`
      SELECT d.id as developer_id, d.name, d.email, d.credits_balance, d.currency
      FROM developer_sessions s
      JOIN developers d ON s.developer_id = d.id
      WHERE s.session_token = ${sessionToken}
      AND s.expires_at > NOW()
      LIMIT 1
    `

    if (!sessions || sessions.length === 0) return null

    const row = sessions[0]
    return {
      id: String(row.developer_id),
      name: String(row.name || ''),
      email: String(row.email || ''),
      credits: Number(row.credits_balance || 0),
      currency: String(row.currency || 'USD'),
    }
  } catch {
    return null
  }
}
