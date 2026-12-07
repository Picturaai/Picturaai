import { NextResponse } from 'next/server'
import { MINTLIFY_DOC_PAGES } from '@/lib/mintlify-docs-catalog'

export async function GET() {
  const lines: string[] = [
    '# Pictura Developer Documentation',
    '',
    '> Unified REST API for Pictura Image Generation (pi-1.5-turbo, pi-2.0-pro, pi-atelier, pi-1.0), PicturaGen v2.5 Video, Pictura Voice S3 Pro, and PicturaCAPTCHA.',
    '',
    '## Machine-Readable Resources',
    '- OpenAPI 3.1 Specification: https://picturaai.sbs/api/docs/openapi',
    '- Interactive Docs Portal: https://picturaai.sbs/docs',
    '- Developer Playground: https://picturaai.sbs/developers/playground',
    '',
    '## Documentation Pages',
  ]

  for (const page of MINTLIFY_DOC_PAGES) {
    const endpointTag = page.method && page.endpoint ? ` [${page.method} ${page.endpoint}]` : ''
    lines.push(
      `- ${page.title}${endpointTag}: https://picturaai.sbs/docs#${page.slug} — ${page.description}`
    )
  }

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
