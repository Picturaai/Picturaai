import { NextResponse } from 'next/server'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

export async function GET() {
  try {
    const specPath = path.join(process.cwd(), 'docs', 'api-reference', 'openapi.json')
    const raw = await readFile(specPath, 'utf-8')
    return new NextResponse(raw, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'inline; filename="pictura-openapi.json"',
        'Cache-Control': 'public, max-age=300',
      },
    })
  } catch {
    return NextResponse.json({ error: 'OpenAPI specification not found' }, { status: 404 })
  }
}
