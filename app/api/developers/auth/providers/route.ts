import { NextResponse } from 'next/server'

export function GET() {
  return NextResponse.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID),
    github: Boolean(process.env.GITHUB_CLIENT_ID),
    apple: Boolean(process.env.APPLE_CLIENT_ID),
  })
}
