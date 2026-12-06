import { NextResponse } from 'next/server'
import { readLocalMediaFile } from '@/lib/showcase-tracks'

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params
  const result = await readLocalMediaFile(filename)
  if (!result) {
    return NextResponse.json({ error: 'Media file not found' }, { status: 404 })
  }

  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      'Content-Type': result.contentType,
      'Content-Length': String(result.buffer.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
