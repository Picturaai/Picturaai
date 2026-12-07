'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Check,
  ChevronRight,
  Copy,
  FileCode2,
  Image as ImageIcon,
  Layers,
  ShieldCheck,
  TerminalSquare,
} from 'lucide-react'
import { toast } from 'sonner'
import { Navbar } from '@/components/pictura/navbar'
import { Footer } from '@/components/pictura/footer'
import { OpenSourceBanner } from '@/components/pictura/open-source-banner'
import { PicturaIcon } from '@/components/pictura/pictura-logo'
import { TrustedByBar } from '@/components/pictura/partner-logos'
import { QuickstartCodeBlock } from '@/components/pictura/quickstart-code-block'

const PRICING_BY_COUNTRY: Record<
  string,
  { currency: string; symbol: string; perImage: number; freeCredits: number; pro: number }
> = {
  NG: { currency: 'NGN', symbol: '₦', perImage: 5, freeCredits: 1000, pro: 5000 },
  US: { currency: 'USD', symbol: '$', perImage: 0.01, freeCredits: 2, pro: 10 },
  GB: { currency: 'GBP', symbol: '£', perImage: 0.008, freeCredits: 1.6, pro: 8 },
  DEFAULT: { currency: 'USD', symbol: '$', perImage: 0.01, freeCredits: 2, pro: 10 },
}

export default function ApiDocsPage() {
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null)
  const pricing = PRICING_BY_COUNTRY.DEFAULT
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [expandedEndpoint, setExpandedEndpoint] = useState<string | null>('/api/v1/generate')

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/developers/auth/session', { credentials: 'include' })
        if (!res.ok) return
        const data = await res.json()
        setIsLoggedIn(Boolean(data?.authenticated))
      } catch {
        setIsLoggedIn(false)
      }
    }
    checkAuth()
  }, [])

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedSnippet(id)
    setTimeout(() => setCopiedSnippet(null), 1800)
    toast.success('Copied to clipboard')
  }

  const endpoints = [
    {
      method: 'POST',
      path: '/api/v1/generate',
      title: 'Generate Image',
      desc: 'Create images from text prompts using Pictura image models',
      params: [
        { name: 'prompt', type: 'string', required: true, desc: 'Text description of the image (up to 2000 chars)' },
        { name: 'model', type: 'string', required: false, desc: 'Model ID (pi-1.5-turbo, pi-1.0, qwen-image-2.0-pro). Default: pi-1.5-turbo' },
        { name: 'style', type: 'string', required: false, desc: 'Style preset (photorealistic, anime, watercolor, minimalist, etc.)' },
        { name: 'size', type: 'string', required: false, desc: 'Dimensions in WIDTHxHEIGHT format (e.g. 1024x1024)' },
        { name: 'width', type: 'number', required: false, desc: 'Image width (256-2048). Default: 1024' },
        { name: 'height', type: 'number', required: false, desc: 'Image height (256-2048). Default: 1024' },
      ],
      response: { id: 'img_...', url: 'https://...', model: 'pi-1.5-turbo', size: '1024x1024', creditsUsed: 0.01 },
    },
    {
      method: 'POST',
      path: '/api/v1/audio/generate',
      title: 'Generate Audio (Beta)',
      desc: 'Compose stereo vocals, Afrobeats, Amapiano, Highlife, and instrumentals with PicturaSound v1',
      params: [
        { name: 'prompt', type: 'string', required: true, desc: 'Musical arrangement, genre, instruments, and vocal mood' },
        { name: 'model', type: 'string', required: false, desc: 'Audio model ID. Default: picturasound-v1' },
        { name: 'bpm', type: 'number', required: false, desc: 'Target tempo in beats per minute (60-180)' },
      ],
      response: { id: 'aud_...', url: 'https://...', model: 'picturasound-v1', sampleRate: 44100, creditsUsed: 0.02 },
    },
    {
      method: 'POST',
      path: '/api/v1/batch',
      title: 'Batch Generation',
      desc: 'Generate multiple images asynchronously (up to 10-50 based on plan)',
      params: [
        { name: 'prompts', type: 'string[]', required: true, desc: 'Array of text prompts' },
        { name: 'model', type: 'string', required: false, desc: 'Model ID for all images' },
        { name: 'style', type: 'string', required: false, desc: 'Style preset for all images' },
        { name: 'width', type: 'number', required: false, desc: 'Image width (256-2048). Default: 1024' },
        { name: 'height', type: 'number', required: false, desc: 'Image height (256-2048). Default: 1024' },
      ],
      response: { jobId: '123', status: 'pending', total_images: 2, status_url: '/api/v1/batch/123' },
    },
    {
      method: 'GET',
      path: '/api/v1/batch/{id}',
      title: 'Get Batch Status',
      desc: 'Retrieve progress and generated image URLs for a batch job',
      params: [],
      response: { jobId: '123', status: 'completed', completed_images: 2, images: [{ prompt: '...', url: 'https://...' }] },
    },
    {
      method: 'POST',
      path: '/api/v1/enhance-prompt',
      title: 'Enhance Prompt',
      desc: 'Expand short prompts into detailed art direction with style guidance',
      params: [
        { name: 'prompt', type: 'string', required: true, desc: 'Original prompt to enhance' },
        { name: 'style', type: 'string', required: false, desc: 'Target style for enhancement' },
      ],
      response: { enhancedPrompt: 'string', suggestions: ['string'] },
    },
    {
      method: 'POST',
      path: '/api/v1/remove-background',
      title: 'Remove Background',
      desc: 'Remove backgrounds from public image URLs or base64 data URIs',
      params: [
        { name: 'image_url', type: 'string', required: true, desc: 'Public HTTPS image URL or base64 data URI (alias: image)' },
      ],
      response: { url: 'https://...', imageUrl: 'https://...', creditsUsed: 0.005 },
    },
    {
      method: 'POST',
      path: '/api/v1/upscale',
      title: 'Upscale Image',
      desc: 'Upscale images 2x-4x using super-resolution',
      params: [
        { name: 'image_url', type: 'string', required: true, desc: 'Public HTTPS image URL or base64 data URI (alias: image)' },
        { name: 'scale', type: 'number', required: false, desc: 'Integer scale factor (2, 3, or 4). Default: 2' },
      ],
      response: { url: 'https://...', scale: 2, creditsUsed: 0.005 },
    },
    {
      method: 'GET',
      path: '/api/v1/models',
      title: 'List Models',
      desc: 'Get available image and audio models, dimension limits, and local currency pricing',
      params: [],
      response: { models: [{ id: 'pi-1.5-turbo', name: 'Pictura 1.5 Turbo', creditCost: 1 }] },
    },
  ]

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background">
        {/* Clean Editorial API Platform Header + Quickstart Card (Matching Reference Layout) */}
        <section id="quick-start" className="pt-24 pb-10 sm:pt-32 sm:pb-14">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium text-primary">Pictura Developers</p>
                <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  API Platform
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Start with <span className="font-semibold text-foreground">{pricing.symbol}{pricing.freeCredits}</span> free starter credits &middot; REST &amp; Next.js ready
              </p>
            </div>

            {/* Developer Quickstart Card (Reference Screenshot 1 Layout) */}
            <div className="rounded-3xl border border-border bg-card p-5 sm:p-8">
              <div className="max-w-xl">
                <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  Developer quickstart
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Make your first API request in minutes. Ship image generation, edits, and PicturaSound audio straight from Next.js, TypeScript, Python, or cURL.
                </p>

                {/* Crisp, content-fitted pill CTAs matching reference proportions */}
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/developers/playground"
                    prefetch={false}
                    className="inline-flex h-9 items-center justify-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90 whitespace-nowrap"
                  >
                    Get started
                  </Link>
                  <Link
                    href={isLoggedIn ? '/developers/dashboard' : '/developers/dashboard'}
                    prefetch={false}
                    className="inline-flex h-9 items-center justify-center rounded-full bg-secondary px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 whitespace-nowrap"
                  >
                    {isLoggedIn ? 'Open console' : 'Create API key'}
                  </Link>
                </div>
              </div>

              <div className="mt-6">
                <QuickstartCodeBlock defaultLang="nextjs" />
              </div>
            </div>

            {/* Next.js & App Router Integration Card (Reference Screenshot 2 Layout) */}
            <div className="mt-6 rounded-3xl border border-border bg-card p-6 sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-2xl">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Build with the Pictura API in Next.js
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Keep your Bearer API key safely on the server with Next.js App Router Route Handlers or Server Actions. Stream generated images directly to your UI and deploy effortlessly on Vercel or AWS.
                  </p>
                </div>
                <Link
                  href="/developers/playground"
                  prefetch={false}
                  className="inline-flex h-10 w-full sm:w-auto items-center justify-center rounded-full bg-secondary px-6 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 whitespace-nowrap shrink-0"
                >
                  Open Playground
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Build Paths (Reference Screenshot 2 Layout) */}
        <section className="py-8 sm:py-12">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground mb-5">
              Build paths
            </h2>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: ImageIcon,
                  title: 'Images API',
                  desc: 'Generate photorealistic visuals, run image-to-image edits, remove backgrounds, and upscale assets up to 4x.',
                  cta: 'Start with Images API',
                  href: '/developers/playground?model=pi-1.5-turbo',
                },
                {
                  icon: AudioLines,
                  title: 'PicturaSound API (Beta)',
                  desc: 'Generate full-arrangement vocals, Afrobeats, Amapiano, Highlife, and 44.1 kHz studio instrumentals from a prompt.',
                  cta: 'Start with Audio API',
                  href: '/models',
                },
                {
                  icon: Layers,
                  title: 'Batch & Next.js Pipelines',
                  desc: 'Orchestrate asynchronous multi-prompt batch jobs inside Next.js Route Handlers with Bearer token auth.',
                  cta: 'Open Developer Console',
                  href: '/developers/dashboard',
                },
              ].map((path) => (
                <article
                  key={path.title}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
                >
                  <div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-foreground">
                      <path.icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-foreground">{path.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{path.desc}</p>
                  </div>
                  <Link
                    href={path.href}
                    prefetch={false}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-primary"
                  >
                    <span>{path.cta}</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Official Partner Trust Strip */}
        <TrustedByBar />

        {/* API Reference */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <FileCode2 className="h-5 w-5 text-primary" strokeWidth={1.75} />
                <h2 className="text-xl font-semibold tracking-tight text-foreground">API Reference</h2>
              </div>
              <span className="self-start sm:self-auto rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-xs text-muted-foreground">
                Base URL: https://picturaai.sbs
              </span>
            </div>

            <div className="space-y-2.5">
              {endpoints.map((ep) => {
                const isOpen = expandedEndpoint === ep.path
                return (
                  <div
                    key={ep.path}
                    className="overflow-hidden rounded-2xl border border-border bg-card"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedEndpoint(isOpen ? null : ep.path)}
                      className="w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/40"
                    >
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                          ep.method === 'POST'
                            ? 'bg-primary/12 text-primary'
                            : 'bg-secondary text-foreground'
                        }`}
                      >
                        {ep.method}
                      </span>
                      <div className="flex-1 min-w-0">
                        <code className="text-xs sm:text-sm font-mono font-medium text-foreground">
                          {ep.path}
                        </code>
                        <span className="ml-2.5 hidden sm:inline text-xs text-muted-foreground">
                          {ep.title}
                        </span>
                      </div>
                      <ChevronRight
                        className={`h-4 w-4 text-muted-foreground transition-transform ${
                          isOpen ? 'rotate-90' : ''
                        }`}
                        strokeWidth={1.75}
                      />
                    </button>

                    {isOpen && (
                      <div className="border-t border-border bg-background p-4 sm:p-5 space-y-5">
                        <p className="text-sm text-muted-foreground">{ep.desc}</p>

                        {ep.params && ep.params.length > 0 && (
                          <div>
                            <h3 className="text-xs font-semibold text-foreground mb-2.5">
                              Request Parameters
                            </h3>
                            <div className="overflow-x-auto rounded-xl border border-border bg-card">
                              <table className="w-full text-xs">
                                <thead className="border-b border-border bg-secondary/40">
                                  <tr>
                                    <th className="text-left px-3.5 py-2.5 font-semibold text-foreground">Name</th>
                                    <th className="text-left px-3.5 py-2.5 font-semibold text-foreground">Type</th>
                                    <th className="text-left px-3.5 py-2.5 font-semibold text-foreground hidden sm:table-cell">Required</th>
                                    <th className="text-left px-3.5 py-2.5 font-semibold text-foreground">Description</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {ep.params.map((param) => (
                                    <tr key={param.name}>
                                      <td className="px-3.5 py-2.5 font-mono font-medium text-primary whitespace-nowrap">
                                        {param.name}
                                      </td>
                                      <td className="px-3.5 py-2.5 font-mono text-muted-foreground whitespace-nowrap">
                                        {param.type}
                                      </td>
                                      <td className="px-3.5 py-2.5 hidden sm:table-cell whitespace-nowrap">
                                        <span
                                          className={
                                            param.required
                                              ? 'text-primary font-medium'
                                              : 'text-muted-foreground'
                                          }
                                        >
                                          {param.required ? 'Required' : 'Optional'}
                                        </span>
                                      </td>
                                      <td className="px-3.5 py-2.5 text-muted-foreground leading-relaxed">
                                        {param.desc}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {ep.response && (
                          <div>
                            <h3 className="text-xs font-semibold text-foreground mb-2">Response</h3>
                            <div className="overflow-x-auto rounded-xl border border-[#2D2520] bg-[#161311] p-3.5">
                              <pre className="text-xs text-[#B5CDA3] font-mono leading-relaxed">
{`{
  "success": true,
  "data": ${JSON.stringify(ep.response, null, 2).split('\n').join('\n  ')}
}`}
                              </pre>
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="text-xs font-semibold text-foreground">Example cURL</h3>
                            <button
                              type="button"
                              onClick={() => {
                                const example =
                                  ep.method === 'GET'
                                    ? `curl "https://picturaai.sbs${ep.path}"${
                                        ep.path.includes('models')
                                          ? ''
                                          : ' -H "Authorization: Bearer pic_your_api_key"'
                                      }`
                                    : `curl -X POST "https://picturaai.sbs${ep.path}" -H "Authorization: Bearer pic_your_api_key" -H "Content-Type: application/json" -d '${JSON.stringify(
                                        ep.params
                                          ?.filter((p) => p.required)
                                          .reduce(
                                            (acc, p) => ({
                                              ...acc,
                                              [p.name]:
                                                p.type === 'string'
                                                  ? p.name === 'prompt'
                                                    ? 'A mountain ridge at sunset'
                                                    : p.name === 'image_url'
                                                    ? 'https://example.com/photo.jpg'
                                                    : 'example'
                                                  : p.type === 'number'
                                                  ? 1024
                                                  : [
                                                      'A mountain ridge at sunset',
                                                      'A minimalist ceramic vase',
                                                    ],
                                            }),
                                            {}
                                          ) || {}
                                      )}'`
                                handleCopy(example, ep.path)
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                            >
                              {copiedSnippet === ep.path ? (
                                <Check className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
                              ) : (
                                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                              )}
                              <span>Copy</span>
                            </button>
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-[#2D2520] bg-[#161311] p-3.5">
                            <pre className="text-xs text-[#E8DDD1] font-mono whitespace-pre-wrap break-all leading-relaxed">
{ep.method === 'GET'
  ? ep.path.includes('models')
    ? `curl "https://picturaai.sbs${ep.path}"`
    : `curl "https://picturaai.sbs${ep.path}" \\\n  -H "Authorization: Bearer pic_your_api_key"`
  : `curl -X POST "https://picturaai.sbs${ep.path}" \\\n  -H "Authorization: Bearer pic_your_api_key" \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(
      ep.params
        ?.filter((p) => p.required)
        .reduce(
          (acc, p) => ({
            ...acc,
            [p.name]:
              p.type === 'string'
                ? p.name === 'prompt'
                  ? 'A mountain ridge at sunset'
                  : p.name === 'image_url'
                  ? 'https://example.com/photo.jpg'
                  : 'example'
                : p.type === 'number'
                ? 1024
                : p.type === 'string[]'
                ? ['A mountain ridge at sunset', 'A minimalist ceramic vase']
                : 'value',
          }),
          {}
        ) || {},
      null,
      2
    )}'`}
                            </pre>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Authentication Note */}
            <div className="mt-6 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-border bg-background text-primary">
                  <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Authentication</h3>
                  <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                    Pass your secret API key as a Bearer token in the Authorization header from your Next.js server or backend:
                  </p>
                  <code className="mt-2.5 inline-block rounded-lg border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground">
                    Authorization: Bearer pic_your_api_key
                  </code>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Simple Pricing */}
        <section className="border-t border-border bg-secondary/20 py-12 sm:py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <h2 className="text-xl font-semibold tracking-tight text-foreground mb-5">
              Simple Pricing
            </h2>
            <div className="grid sm:grid-cols-2 gap-4 max-w-2xl">
              <div className="rounded-2xl border border-border bg-card p-6">
                <p className="text-xs font-medium text-muted-foreground">Free Tier</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                  {pricing.symbol}0
                  <span className="text-sm font-normal text-muted-foreground">/mo</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs sm:text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
                    <span>{pricing.symbol}{pricing.freeCredits} free starter credits</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
                    <span>All image &amp; audio models included</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
                    <span>Next.js &amp; REST API access</span>
                  </li>
                </ul>
                <Link
                  href="/developers/dashboard"
                  prefetch={false}
                  className="mt-6 inline-flex h-9 w-full items-center justify-center rounded-xl border border-border bg-background text-sm font-medium text-foreground transition-colors hover:bg-secondary/60"
                >
                  {isLoggedIn ? 'Open Console' : 'Get Started'}
                </Link>
              </div>

              <div className="rounded-2xl border border-primary/40 bg-card p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-primary">Pay-as-you-go Pro</p>
                  <span className="text-xs font-medium text-primary">Recommended</span>
                </div>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                  {pricing.symbol}{pricing.pro}
                  <span className="text-sm font-normal text-muted-foreground">/bundle</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs sm:text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
                    <span>1,000+ high-res generations</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
                    <span>Prepaid credits that never expire</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
                    <span>Priority routing &amp; higher rate limits</span>
                  </li>
                </ul>
                <Link
                  href="/developers/dashboard"
                  prefetch={false}
                  className="mt-6 inline-flex h-9 w-full items-center justify-center rounded-xl bg-foreground text-sm font-medium text-background transition-opacity hover:opacity-90"
                >
                  {isLoggedIn ? 'Add Credits' : 'Start Building'}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 text-center">
            <PicturaIcon size={32} className="mx-auto mb-4" />
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {isLoggedIn ? 'Continue building' : 'Ready to ship with Pictura?'}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {isLoggedIn
                ? 'Manage API keys, organizations, and usage in your developer console.'
                : 'Create an API key and test your first Next.js request in under two minutes.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/developers/dashboard"
                prefetch={false}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                <span>{isLoggedIn ? 'Go to Console' : 'Create API Key'}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <Link
                href="/developers/playground"
                prefetch={false}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary/60"
              >
                <TerminalSquare className="h-4 w-4 text-primary" strokeWidth={1.75} />
                <span>Playground</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <div className="px-6 pb-16">
        <OpenSourceBanner description="The API you are reading about is open source. Every endpoint on this page is implemented in the public Pictura repository — read the handlers, report a bug, or send a fix." />
      </div>
      <Footer />
    </>
  )
}
