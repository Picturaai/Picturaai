'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  Check,
  Copy,
  Code2,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Scissors,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react'
import { VercelMark, AwsLogo, SendPulseMark } from './partner-logos'
import { GitHubIcon } from './github-star-button'

type LangTab = 'curl' | 'python' | 'typescript'

const API_SNIPPETS: Record<LangTab, string> = {
  curl: `curl -X POST https://picturaai.sbs/api/v1/generate \\
  -H "Authorization: Bearer pic_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "pi-1.5-turbo",
    "prompt": "Warm ceramic vase in daylight",
    "width": 1024,
    "height": 1024
  }'`,
  python: `import requests

res = requests.post(
    "https://picturaai.sbs/api/v1/generate",
    headers={
        "Authorization": "Bearer pic_...",
    },
    json={
        "model": "pi-1.5-turbo",
        "prompt": "Warm ceramic vase in daylight",
        "width": 1024,
        "height": 1024,
    },
)
print(res.json()["url"])`,
  typescript: `const res = await fetch(
  "https://picturaai.sbs/api/v1/generate",
  {
    method: "POST",
    headers: {
      Authorization: "Bearer pic_...",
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
}

const TOOL_TILES = [
  { label: 'Generate', icon: ImageIcon },
  { label: 'Transform', icon: SlidersHorizontal },
  { label: 'Remove BG', icon: Scissors },
  { label: 'Upscale', icon: Maximize2 },
  { label: 'Batch API', icon: Layers },
  { label: 'REST SDK', icon: Code2 },
]

export function PlatformUseCases() {
  const [lang, setLang] = useState<LangTab>('typescript')
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(API_SNIPPETS[lang]).catch(() => {})
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <section className="border-t border-border/60 bg-background py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        {/* Editorial header matching reference layout */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl text-balance">
            Use cases driven by our platform
          </h2>
          <p className="mt-3.5 text-base leading-relaxed text-muted-foreground text-pretty">
            One clean REST API for image generation, editing, batch jobs, and media pipelines — built to ship straight into production.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/developers/dashboard"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
            >
              Start building
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/api-docs"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary/60"
            >
              API Reference
            </Link>
          </div>
        </div>

        {/* 3 Reference-inspired Platform Pillars: Build · Transform · Connect */}
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {/* Card 1: Build — Live interactive code endpoint card */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
            <div className="border-b border-border bg-[#1E1916] p-4 text-[#F8F4EE]">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-1">
                  {(['curl', 'python', 'typescript'] as LangTab[]).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setLang(tab)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        lang === tab
                          ? 'bg-primary text-primary-foreground'
                          : 'text-[#C8BBAE] hover:text-white'
                      }`}
                    >
                      {tab === 'curl' ? 'cURL' : tab === 'python' ? 'Python' : 'TypeScript'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy API snippet"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 text-[#D8CCC0] transition-colors hover:border-white/30 hover:text-white"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
              <div className="mt-2.5 flex items-center gap-2 font-mono text-[11px] text-[#C8BBAE]">
                <Terminal className="h-3 w-3 text-primary flex-shrink-0" />
                <span className="truncate">POST /api/v1/generate</span>
              </div>
              <pre className="mt-2.5 h-[168px] overflow-x-auto font-mono text-[11px] leading-relaxed text-[#EFE7DD]">
                <code>{API_SNIPPETS[lang]}</code>
              </pre>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h3 className="text-lg font-semibold text-foreground">Build</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Ship photorealistic visuals, style presets, and batch pipelines with a single predictable endpoint and native SDK snippets.
              </p>
              <Link
                href="/developers/playground"
                className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Open API Playground
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 2: Transform — Clean 2x3 capability tile matrix */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex h-[258px] items-center justify-center border-b border-border bg-secondary/45 p-6">
              <div className="grid grid-cols-3 gap-3 w-full max-w-[260px]">
                {TOOL_TILES.map((tool) => (
                  <div
                    key={tool.label}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-card p-3.5 text-center"
                  >
                    <tool.icon className="h-5 w-5 text-foreground" />
                    <span className="text-[10px] font-medium text-muted-foreground whitespace-nowrap">
                      {tool.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h3 className="text-lg font-semibold text-foreground">Transform</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Go beyond generation with built-in image-to-image editing, 2x–4x super-resolution upscaling, background removal, and prompt expansion.
              </p>
              <Link
                href="/api-docs"
                className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Explore endpoints
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 3: Connect — Clean 2x2 real ecosystem integration tiles */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex h-[258px] items-center justify-center border-b border-border bg-secondary/45 p-6">
              <div className="grid grid-cols-2 gap-3.5 w-full max-w-[208px]">
                <div
                  className="flex h-[84px] items-center justify-center rounded-2xl border border-border bg-card p-4 text-foreground"
                  title="Vercel"
                >
                  <VercelMark className="h-7 w-7 text-foreground" />
                </div>
                <div
                  className="flex h-[84px] items-center justify-center rounded-2xl border border-border bg-card p-4"
                  title="AWS"
                >
                  <AwsLogo className="h-9 w-auto" />
                </div>
                <div
                  className="flex h-[84px] items-center justify-center rounded-2xl border border-border bg-card p-4"
                  title="SendPulse"
                >
                  <SendPulseMark className="h-8 w-8" />
                </div>
                <div
                  className="flex h-[84px] items-center justify-center rounded-2xl border border-border bg-[#1E1916] p-4 text-white"
                  title="GitHub"
                >
                  <GitHubIcon className="h-7 w-7" />
                </div>
              </div>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h3 className="text-lg font-semibold text-foreground">Connect</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Plug Pictura cleanly into Vercel edge apps, AWS S3 storage, SendPulse campaigns, and GitHub workflows with simple Bearer auth.
              </p>
              <Link
                href="/developers/dashboard"
                className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Create an API key
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
