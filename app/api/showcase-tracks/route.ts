import { NextResponse } from 'next/server'
import { getShowcaseTracks } from '@/lib/showcase-tracks'

export async function GET() {
  const tracks = await getShowcaseTracks()
  return NextResponse.json(
    {
      model: 'picturasound-v1',
      status: 'beta',
      tracks,
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  )
}
