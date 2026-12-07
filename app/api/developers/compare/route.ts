import { NextRequest, NextResponse } from 'next/server'
import { requireDeveloperSession } from '@/lib/developer-auth'

export async function POST(request: NextRequest) {
  try {
    const session = await requireDeveloperSession(request)
    if (!session.ok) return session.response

    const { prompt, model } = await request.json()

    if (!prompt || !model) {
      return NextResponse.json({ error: 'Prompt and model are required' }, { status: 400 })
    }

    const origin = new URL(request.url).origin
    const response = await fetch(`${origin}/api/generate/text-to-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        model: model === 'pi-1.5-turbo' || model === 'pi-1.0' ? model : 'pi-1.0',
        width: 1024,
        height: 1024,
        internal: true,
        developerId: session.developerId,
        forceProvider: model,
      }),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      return NextResponse.json({ error: error.error || 'Generation failed' }, { status: 500 })
    }

    const data = await response.json()
    return NextResponse.json({ url: data.url })
  } catch (error) {
    console.error('Compare error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
