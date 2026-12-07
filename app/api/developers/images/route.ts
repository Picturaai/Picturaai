import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import { requireDeveloperSession } from '@/lib/developer-auth'

export async function GET(request: NextRequest) {
  try {
    const session = await requireDeveloperSession(request)
    if (!session.ok) return session.response

    const developerId = session.developerId
    const { searchParams } = new URL(request.url)
    const model = searchParams.get('model')
    const style = searchParams.get('style')
    const favorites = searchParams.get('favorites') === 'true'

    let query = `
      SELECT * FROM image_history 
      WHERE developer_id = $1
    `
    const params: (string | boolean)[] = [developerId]
    let paramIndex = 2

    if (model && model !== 'all') {
      query += ` AND model = $${paramIndex}`
      params.push(model)
      paramIndex++
    }

    if (style && style !== 'all') {
      query += ` AND style_preset = $${paramIndex}`
      params.push(style)
      paramIndex++
    }

    if (favorites) {
      query += ` AND is_favorite = true`
    }

    query += ` ORDER BY created_at DESC LIMIT 100`

    const images = await sql.query(query, params)

    return NextResponse.json({ images })
  } catch (error) {
    console.error('Images fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
