'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  Blocks,
  Braces,
  Check,
  Copy,
  FileCode2,
  GitBranch,
  Server,
  Image as ImageIcon,
  Maximize2,
  Scissors,
  Search,
} from 'lucide-react'
import { VercelMark, AwsLogo, SendPulseMark } from './partner-logos'
import { GitHubIcon } from './github-star-button'

type LangTab = 'nextjs' | 'typescript' | 'python' | 'curl'

interface CodeLine {
  num: number
  tokens: { text: string; tone?: 'kw' | 'str' | 'fn' | 'dim' | 'base' }[]
}

const CODE_META: Record<LangTab, { filename: string; raw: string; lines: CodeLine[] }> = {
  nextjs: {
    filename: 'app/api/pictura/route.ts',
    raw: `import { NextResponse } from "next/server"

export async function POST(req: Request) {
  const { prompt } = await req.json()
  const res = await fetch("https://picturaai.sbs/api/v1/generate", {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "pi-1.5-turbo",
      prompt,
      size: "1024x1024",
    }),
  })
  return NextResponse.json(await res.json())
}`,
    lines: [
      { num: 1, tokens: [{ text: 'import ', tone: 'kw' }, { text: '{ NextResponse } ', tone: 'base' }, { text: 'from ', tone: 'kw' }, { text: '"next/server"', tone: 'str' }] },
      { num: 2, tokens: [] },
      { num: 3, tokens: [{ text: 'export async function ', tone: 'kw' }, { text: 'POST', tone: 'fn' }, { text: '(req: Request) {', tone: 'dim' }] },
      { num: 4, tokens: [{ text: '  const ', tone: 'kw' }, { text: '{ prompt } = ', tone: 'base' }, { text: 'await ', tone: 'kw' }, { text: 'req.', tone: 'base' }, { text: 'json', tone: 'fn' }, { text: '()', tone: 'dim' }] },
      { num: 5, tokens: [{ text: '  const ', tone: 'kw' }, { text: 'res = ', tone: 'base' }, { text: 'await ', tone: 'kw' }, { text: 'fetch', tone: 'fn' }, { text: '(', tone: 'dim' }, { text: '"https://picturaai.sbs/api/v1/generate"', tone: 'str' }, { text: ', {', tone: 'dim' }] },
      { num: 6, tokens: [{ text: '    method: ', tone: 'base' }, { text: '"POST"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 7, tokens: [{ text: '    headers: { Authorization: ', tone: 'base' }, { text: '`Bearer ${process.env.PICTURA_API_KEY}`', tone: 'str' }, { text: ' },', tone: 'dim' }] },
      { num: 8, tokens: [{ text: '    body: JSON.', tone: 'base' }, { text: 'stringify', tone: 'fn' }, { text: '({', tone: 'dim' }] },
      { num: 9, tokens: [{ text: '      model: ', tone: 'base' }, { text: '"pi-1.5-turbo"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 10, tokens: [{ text: '      prompt, size: ', tone: 'base' }, { text: '"1024x1024"', tone: 'str' }] },
      { num: 11, tokens: [{ text: '    }),', tone: 'dim' }] },
      { num: 12, tokens: [{ text: '  })', tone: 'dim' }] },
      { num: 13, tokens: [{ text: '  return ', tone: 'kw' }, { text: 'NextResponse.', tone: 'base' }, { text: 'json', tone: 'fn' }, { text: '(await res.json())', tone: 'dim' }] },
      { num: 14, tokens: [{ text: '}', tone: 'dim' }] },
    ],
  },
  python: {
    filename: 'pictura.py',
    raw: `import requests

client = requests.Session()
client.headers["Authorization"] = "Bearer pic_live_..."

res = client.post(
    "https://picturaai.sbs/api/v1/generate",
    json={
        "model": "pi-1.5-turbo",
        "prompt": "Warm ceramic vase in daylight",
        "width": 1024,
        "height": 1024,
    },
)
print(res.json()["url"])`,
    lines: [
      { num: 1, tokens: [{ text: 'import ', tone: 'kw' }, { text: 'requests', tone: 'base' }] },
      { num: 2, tokens: [] },
      { num: 3, tokens: [{ text: 'client ', tone: 'base' }, { text: '= ', tone: 'dim' }, { text: 'requests.', tone: 'base' }, { text: 'Session', tone: 'fn' }, { text: '()', tone: 'dim' }] },
      { num: 4, tokens: [{ text: 'client.headers[', tone: 'base' }, { text: '"Authorization"', tone: 'str' }, { text: '] = ', tone: 'dim' }, { text: '"Bearer pic_..."', tone: 'str' }] },
      { num: 5, tokens: [] },
      { num: 6, tokens: [{ text: 'res ', tone: 'base' }, { text: '= ', tone: 'dim' }, { text: 'client.', tone: 'base' }, { text: 'post', tone: 'fn' }, { text: '(', tone: 'dim' }] },
      { num: 7, tokens: [{ text: '    "https://picturaai.sbs/api/v1/generate"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 8, tokens: [{ text: '    json', tone: 'base' }, { text: '={', tone: 'dim' }] },
      { num: 9, tokens: [{ text: '        "model"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '"pi-1.5-turbo"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 10, tokens: [{ text: '        "prompt"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '"Warm ceramic vase"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 11, tokens: [{ text: '        "width"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '1024', tone: 'kw' }, { text: ', ', tone: 'dim' }, { text: '"height"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '1024', tone: 'kw' }] },
      { num: 12, tokens: [{ text: '    },', tone: 'dim' }] },
      { num: 13, tokens: [{ text: ')', tone: 'dim' }] },
      { num: 14, tokens: [{ text: 'print', tone: 'fn' }, { text: '(res.', tone: 'dim' }, { text: 'json', tone: 'fn' }, { text: '()[', tone: 'dim' }, { text: '"url"', tone: 'str' }, { text: '])', tone: 'dim' }] },
    ],
  },
  typescript: {
    filename: 'generate.ts',
    raw: `const res = await fetch(
  "https://picturaai.sbs/api/v1/generate",
  {
    method: "POST",
    headers: {
      Authorization: "Bearer pic_live_...",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "pi-1.5-turbo",
      prompt: "Warm ceramic vase in daylight",
      width: 1024,
      height: 1024,
    }),
  }
)
const { url } = await res.json()`,
    lines: [
      { num: 1, tokens: [{ text: 'const ', tone: 'kw' }, { text: 'res ', tone: 'base' }, { text: '= ', tone: 'dim' }, { text: 'await ', tone: 'kw' }, { text: 'fetch', tone: 'fn' }, { text: '(', tone: 'dim' }] },
      { num: 2, tokens: [{ text: '  "https://picturaai.sbs/api/v1/generate"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 3, tokens: [{ text: '  {', tone: 'dim' }] },
      { num: 4, tokens: [{ text: '    method: ', tone: 'base' }, { text: '"POST"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 5, tokens: [{ text: '    headers: {', tone: 'base' }] },
      { num: 6, tokens: [{ text: '      Authorization: ', tone: 'base' }, { text: '"Bearer pic_..."', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 7, tokens: [{ text: '      "Content-Type": ', tone: 'str' }, { text: '"application/json"', tone: 'str' }] },
      { num: 8, tokens: [{ text: '    },', tone: 'dim' }] },
      { num: 9, tokens: [{ text: '    body: JSON.', tone: 'base' }, { text: 'stringify', tone: 'fn' }, { text: '({', tone: 'dim' }] },
      { num: 10, tokens: [{ text: '      model: ', tone: 'base' }, { text: '"pi-1.5-turbo"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 11, tokens: [{ text: '      prompt: ', tone: 'base' }, { text: '"Warm ceramic vase"', tone: 'str' }] },
      { num: 12, tokens: [{ text: '    }),', tone: 'dim' }] },
      { num: 13, tokens: [{ text: '  }', tone: 'dim' }] },
      { num: 14, tokens: [{ text: 'const ', tone: 'kw' }, { text: '{ url } = ', tone: 'base' }, { text: 'await ', tone: 'kw' }, { text: 'res.', tone: 'base' }, { text: 'json', tone: 'fn' }, { text: '()', tone: 'dim' }] },
    ],
  },
  curl: {
    filename: 'request.sh',
    raw: `curl -X POST https://picturaai.sbs/api/v1/generate \\
  -H "Authorization: Bearer pic_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "pi-1.5-turbo",
    "prompt": "Warm ceramic vase in daylight",
    "width": 1024,
    "height": 1024
  }'`,
    lines: [
      { num: 1, tokens: [{ text: 'curl ', tone: 'fn' }, { text: '-X POST \\', tone: 'kw' }] },
      { num: 2, tokens: [{ text: '  https://picturaai.sbs/api/v1/generate \\', tone: 'str' }] },
      { num: 3, tokens: [{ text: '  -H ', tone: 'kw' }, { text: '"Authorization: Bearer pic_..." \\', tone: 'str' }] },
      { num: 4, tokens: [{ text: '  -H ', tone: 'kw' }, { text: '"Content-Type: application/json" \\', tone: 'str' }] },
      { num: 5, tokens: [{ text: "  -d '{", tone: 'dim' }] },
      { num: 6, tokens: [{ text: '    "model"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '"pi-1.5-turbo"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 7, tokens: [{ text: '    "prompt"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '"Warm ceramic vase"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 8, tokens: [{ text: '    "width"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '1024', tone: 'kw' }, { text: ',', tone: 'dim' }] },
      { num: 9, tokens: [{ text: '    "height"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '1024', tone: 'kw' }] },
      { num: 10, tokens: [{ text: "  }'", tone: 'dim' }] },
    ],
  },
}

const TOOL_TILES = [
  { id: 'json', label: 'REST JSON', endpoint: 'POST /api/v1/generate', icon: Braces },
  { id: 'cdn', label: 'Edge CDN', endpoint: 'Global sub-second asset delivery', icon: Server },
  { id: 'image', label: 'Image Gen', endpoint: 'Up to 2048px pi-1.5-turbo', icon: ImageIcon },
  { id: 'bg', label: 'Remove BG', endpoint: 'POST /api/v1/remove-background', icon: Scissors },
  { id: 'upscale', label: 'Upscale 4x', endpoint: 'POST /api/v1/upscale', icon: Maximize2 },
  { id: 'batch', label: 'Batch Jobs', endpoint: 'POST /api/v1/batch', icon: Blocks },
]

const PARTNER_TILES = [
  { id: 'vercel', name: 'Vercel', note: 'Edge functions & Next.js SDK ready' },
  { id: 'aws', name: 'AWS', note: 'Direct S3 & CloudFront media pipelines' },
  { id: 'sendpulse', name: 'SendPulse', note: 'Dynamic campaign visuals via webhook' },
  { id: 'github', name: 'GitHub', note: 'Open source models & CI asset workflows' },
]

function tokenColor(tone?: 'kw' | 'str' | 'fn' | 'dim' | 'base') {
  switch (tone) {
    case 'kw':
      return 'text-[#E39A63]'
    case 'str':
      return 'text-[#B5CDA3]'
    case 'fn':
      return 'text-[#F2C794]'
    case 'dim':
      return 'text-[#8C7E71]'
    default:
      return 'text-[#F3ECE4]'
  }
}

export function PlatformUseCases() {
  const [lang, setLang] = useState<LangTab>('nextjs')
  const [copied, setCopied] = useState(false)
  const [activeTool, setActiveTool] = useState(TOOL_TILES[0])
  const [activePartner, setActivePartner] = useState(PARTNER_TILES[0])

  const currentCode = CODE_META[lang]

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(currentCode.raw).catch(() => {})
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <section className="border-t border-border/60 bg-background py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-6">
        {/* Clean editorial header matching reference proportions */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl text-balance">
            Use cases driven by <span className="text-primary">our platform</span>
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground text-pretty">
            One clean REST API for image generation, editing, batch jobs, and media pipelines — built to ship straight into production.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/api-docs"
              prefetch={false}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-secondary px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80"
            >
              Learn more
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/developers/dashboard"
              prefetch={false}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:text-primary"
            >
              Start building
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* 3 OpenAI-inspired Editorial Pillars: large framed showcase + clean unboxed copy beneath */}
        <div className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-8">
          {/* Pillar 1: Build — Authentic IDE window tucked into warm editorial canvas */}
          <article className="flex flex-col">
            <div className="relative h-[320px] overflow-hidden rounded-3xl border border-border bg-[#E6D5C3] sm:h-[340px]">
              {/* Subtle flat architectural framing lines (no gradient) */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
              >
                <defs>
                  <pattern id="build-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#B77B4B" strokeWidth="0.6" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#build-grid)" />
              </svg>

              {/* Tucked-in IDE window matching reference framing */}
              <div className="absolute bottom-0 left-5 right-0 top-6 flex flex-col overflow-hidden rounded-tl-2xl border-l border-t border-[#342C26] bg-[#161311] text-[#F5EFE8]">
                {/* Editor Top Bar */}
                <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#1E1A17] px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#D96B52]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#DDA853]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#7BA87A]" />
                    </div>
                    <span className="ml-1 truncate rounded-md bg-[#161311] px-2 py-0.5 font-mono text-[10px] text-[#E6DBD0]">
                      {currentCode.filename}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {(['nextjs', 'typescript', 'python', 'curl'] as LangTab[]).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setLang(tab)}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors whitespace-nowrap ${
                          lang === tab
                            ? 'bg-primary text-primary-foreground'
                            : 'text-[#A99B8E] hover:text-white'
                        }`}
                      >
                        {tab === 'nextjs' ? 'Next.js' : tab === 'typescript' ? 'TS' : tab === 'python' ? 'Py' : 'cURL'}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleCopy}
                      aria-label="Copy API snippet"
                      className="ml-0.5 flex h-6 w-6 items-center justify-center rounded text-[#B7A99B] transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {copied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </div>
                </div>

                {/* IDE Body: slim left icon rail + numbered code */}
                <div className="flex flex-1 min-h-0">
                  <div
                    aria-hidden="true"
                    className="flex w-9 flex-shrink-0 flex-col items-center gap-3.5 border-r border-white/8 bg-[#1A1614] py-3 text-[#7D7064]"
                  >
                    <FileCode2 className="h-3.5 w-3.5 text-[#E8DDD1]" />
                    <Search className="h-3.5 w-3.5" />
                    <GitBranch className="h-3.5 w-3.5" />
                    <Blocks className="h-3.5 w-3.5" />
                  </div>
                  <div className="flex-1 overflow-hidden px-3 py-2.5 font-mono text-[10.5px] leading-[1.65]">
                    {currentCode.lines.map((line) => (
                      <div key={line.num} className="flex items-baseline gap-2.5 whitespace-pre">
                        <span className="w-4 flex-shrink-0 select-none text-right text-[10px] text-[#665A4F] tabular-nums">
                          {line.num}
                        </span>
                        <span className="truncate">
                          {line.tokens.map((tok, i) => (
                            <span key={i} className={tokenColor(tok.tone)}>
                              {tok.text}
                            </span>
                          ))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Clean unboxed editorial typography directly below */}
            <div className="mt-5">
              <h3 className="text-2xl font-semibold tracking-tight text-foreground">Build</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                Ship photorealistic image workflows and batch pipelines with our REST API and native Python or TypeScript snippets.
              </p>
              <Link
                href="/developers/playground"
                prefetch={false}
                className="mt-3.5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Open API Playground
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>

          {/* Pillar 2: Transform — Deep espresso & warm terracotta tactile 2x3 tool tiles (zero white cards) */}
          <article className="flex flex-col">
            <div className="relative flex h-[320px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-[#2C241E] bg-[#181411] px-6 sm:h-[340px]">
              {/* Subtle flat geometric rings motif */}
              <svg
                aria-hidden="true"
                viewBox="0 0 360 340"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <circle cx="180" cy="170" r="108" fill="none" stroke="#2D251F" strokeWidth="1" />
                <circle cx="180" cy="170" r="154" fill="none" stroke="#251F1A" strokeWidth="1" strokeDasharray="4 4" />
              </svg>

              {/* 2x3 Tactile Dark Espresso Tool Tiles */}
              <div className="relative z-10 grid grid-cols-3 gap-3.5 sm:gap-4">
                {TOOL_TILES.map((tool) => {
                  const isSelected = activeTool.id === tool.id
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveTool(tool)}
                      aria-label={tool.label}
                      aria-pressed={isSelected}
                      className={`flex h-[68px] w-[68px] items-center justify-center rounded-2xl border transition-colors sm:h-[74px] sm:w-[74px] ${
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-[#332A24] bg-[#221C18] text-[#EFE6DC] hover:border-primary/60'
                      }`}
                    >
                      <tool.icon className="h-6 w-6" strokeWidth={1.75} />
                    </button>
                  )
                })}
              </div>

              {/* Interactive active tile readout */}
              <div className="relative z-10 mt-5 rounded-full border border-[#342B24] bg-[#221C18] px-3.5 py-1 text-[11px] text-[#F4EDE4]">
                <span className="font-semibold">{activeTool.label}</span>
                <span className="mx-1.5 text-[#8F8174]" aria-hidden="true">·</span>
                <span className="font-mono text-[10.5px] text-[#C8B9AB]">{activeTool.endpoint}</span>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="text-2xl font-semibold tracking-tight text-foreground">Transform</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                Go beyond generation with built-in image-to-image editing, 4x upscaling, background removal, and edge delivery.
              </p>
              <Link
                href="/api-docs"
                prefetch={false}
                className="mt-3.5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Explore endpoints
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>

          {/* Pillar 3: Connect — Warm sandstone architectural 2x2 official partner tiles (zero stark white cards) */}
          <article className="flex flex-col">
            <div className="relative flex h-[320px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-border bg-[#E3D3C1] px-6 sm:h-[340px]">
              {/* Subtle flat dot-grid canvas motif */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
              >
                <defs>
                  <pattern id="connect-dots" width="22" height="22" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1" fill="#9E8269" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#connect-dots)" />
              </svg>

              {/* 2x2 Ecosystem Tiles in warm sandstone / espresso finish */}
              <div className="relative z-10 grid grid-cols-2 gap-3.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => setActivePartner(PARTNER_TILES[0])}
                  aria-label="Vercel integration"
                  aria-pressed={activePartner.id === 'vercel'}
                  className={`flex h-[84px] w-[96px] items-center justify-center rounded-2xl border bg-[#1B1613] text-[#FAF6F1] transition-colors sm:h-[90px] sm:w-[104px] ${
                    activePartner.id === 'vercel' ? 'border-primary ring-2 ring-primary/35' : 'border-[#332A24] hover:border-primary/60'
                  }`}
                >
                  <VercelMark className="h-7 w-7 text-[#FAF6F1]" />
                </button>

                <button
                  type="button"
                  onClick={() => setActivePartner(PARTNER_TILES[1])}
                  aria-label="AWS integration"
                  aria-pressed={activePartner.id === 'aws'}
                  className={`flex h-[84px] w-[96px] items-center justify-center rounded-2xl border bg-[#F4ECE2] transition-colors sm:h-[90px] sm:w-[104px] ${
                    activePartner.id === 'aws' ? 'border-primary ring-2 ring-primary/35' : 'border-[#D1BFA9] hover:border-primary/60'
                  }`}
                >
                  <AwsLogo className="h-9 w-auto" />
                </button>

                <button
                  type="button"
                  onClick={() => setActivePartner(PARTNER_TILES[2])}
                  aria-label="SendPulse integration"
                  aria-pressed={activePartner.id === 'sendpulse'}
                  className={`flex h-[84px] w-[96px] items-center justify-center rounded-2xl border bg-[#F4ECE2] transition-colors sm:h-[90px] sm:w-[104px] ${
                    activePartner.id === 'sendpulse' ? 'border-primary ring-2 ring-primary/35' : 'border-[#D1BFA9] hover:border-primary/60'
                  }`}
                >
                  <SendPulseMark className="h-8 w-8" />
                </button>

                <button
                  type="button"
                  onClick={() => setActivePartner(PARTNER_TILES[3])}
                  aria-label="GitHub integration"
                  aria-pressed={activePartner.id === 'github'}
                  className={`flex h-[84px] w-[96px] items-center justify-center rounded-2xl border bg-[#1B1613] text-[#FAF6F1] transition-colors sm:h-[90px] sm:w-[104px] ${
                    activePartner.id === 'github' ? 'border-primary ring-2 ring-primary/35' : 'border-[#332A24] hover:border-primary/60'
                  }`}
                >
                  <GitHubIcon className="h-7 w-7" />
                </button>
              </div>

              <div className="relative z-10 mt-5 rounded-full border border-[#CCB9A3] bg-[#F4ECE2] px-3.5 py-1 text-[11px] text-foreground">
                <span className="font-semibold">{activePartner.name}</span>
                <span className="mx-1.5 text-muted-foreground" aria-hidden="true">·</span>
                <span className="text-muted-foreground">{activePartner.note}</span>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="text-2xl font-semibold tracking-tight text-foreground">Connect</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                Plug Pictura directly into Vercel edge apps, AWS S3 storage, SendPulse campaigns, and GitHub workflows with Bearer auth.
              </p>
              <Link
                href="/developers/dashboard?tab=api-keys"
                prefetch={false}
                className="mt-3.5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Create an API key
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
