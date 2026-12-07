'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, Check, ChevronRight, Copy, TerminalSquare } from 'lucide-react'
import { toast } from 'sonner'
import { Navbar } from '@/components/pictura/navbar'
import { Footer } from '@/components/pictura/footer'
import { OpenSourceBanner } from '@/components/pictura/open-source-banner'
import { PicturaIcon } from '@/components/pictura/pictura-logo'
import { TrustedByBar } from '@/components/pictura/partner-logos'
import { QuickstartCodeBlock } from '@/components/pictura/quickstart-code-block'
import { CountryCurrencySwitcher } from '@/components/pictura/country-currency-switcher'
import { API_ENDPOINTS, buildEndpointSnippet } from '@/lib/api-docs-data'
import { useGeoPricing } from '@/hooks/use-geo-pricing'

export default function ApiDocsPage() {
  const { country, formatModelPrice, starterCreditsFormatted, formatUsd } = useGeoPricing()
  const [copiedId, setCopiedId] = useState<string | null>(null)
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
    navigator.clipboard.writeText(text).catch(() => {})
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1800)
    toast.success('Copied to clipboard')
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-24 pb-16">
        {/* Hero */}
        <section className="mx-auto max-w-4xl px-5 sm:px-6 text-center space-y-5">
          <p className="text-xs font-medium text-primary">Pictura Developers · REST v1 · {country.flag} {country.name}</p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
            Simple API for <span className="text-primary">image &amp; audio</span> generation
          </h1>
          <p className="mx-auto max-w-2xl text-base text-muted-foreground leading-relaxed">
            Generate high-resolution images, enhance prompts, upscale assets, and synthesize audio
            with a single Bearer API key. Start with{' '}
            <span className="font-semibold text-foreground">{starterCreditsFormatted}</span>
            {country.currency !== 'USD' ? ' ($15)' : ''} in free credits in {country.name}.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/developers/dashboard"
              prefetch={false}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              <span>{isLoggedIn ? 'Open Dashboard' : 'Get Free API Key'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/developers/playground"
              prefetch={false}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-secondary whitespace-nowrap"
            >
              <TerminalSquare className="h-4 w-4 text-primary" />
              <span>Playground</span>
            </Link>
            <Link
              href="/docs"
              prefetch={false}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-secondary whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4 text-muted-foreground" />
              <span>Full Docs</span>
            </Link>
          </div>
        </section>

        {/* Quickstart */}
        <section id="quick-start" className="mx-auto max-w-4xl px-5 sm:px-6 mt-14">
          <div className="rounded-2xl border border-border bg-secondary/40 p-5 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Quickstart</h2>
                <p className="text-sm text-muted-foreground">
                  Call <code className="font-mono text-foreground">https://picturaai.sbs/api/v1/generate</code> from Next.js, Node, Python, or cURL.
                </p>
              </div>
              <code className="font-mono text-xs text-muted-foreground">
                Authorization: Bearer pic_...
              </code>
            </div>
            <QuickstartCodeBlock defaultLang="nextjs" />
          </div>
        </section>

        {/* Endpoints */}
        <section id="endpoints" className="mx-auto max-w-4xl px-5 sm:px-6 mt-16 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">Endpoints</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Click any endpoint to inspect parameters, sample request, and JSON response.
              </p>
            </div>
            <Link
              href="/docs"
              prefetch={false}
              className="text-xs font-medium text-primary hover:underline whitespace-nowrap shrink-0"
            >
              Read complete reference →
            </Link>
          </div>

          <div className="space-y-2.5">
            {API_ENDPOINTS.map((ep) => {
              const isOpen = expandedEndpoint === ep.path
              const curlSnippet = buildEndpointSnippet(ep, 'curl')
              return (
                <div
                  key={ep.path}
                  className="overflow-hidden rounded-2xl border border-border bg-card"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedEndpoint(isOpen ? null : ep.path)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/40"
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
                    <div className="min-w-0 flex-1">
                      <code className="font-mono text-xs sm:text-sm font-medium text-foreground">
                        {ep.path}
                      </code>
                      <span className="hidden sm:inline sm:ml-3 text-xs text-muted-foreground">
                        {ep.title}
                      </span>
                    </div>
                    <span className="hidden md:inline text-xs text-muted-foreground tabular-nums">
                      {ep.creditNote}
                    </span>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                        isOpen ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="space-y-4 border-t border-border bg-background p-4 sm:p-5">
                      <p className="text-sm text-muted-foreground leading-relaxed">{ep.desc}</p>

                      {ep.params.length > 0 && (
                        <div className="overflow-x-auto rounded-xl border border-border bg-card">
                          <table className="w-full min-w-[440px] text-left text-xs">
                            <thead className="border-b border-border bg-secondary/40">
                              <tr>
                                <th className="px-3.5 py-2 font-semibold text-foreground">Parameter</th>
                                <th className="px-3.5 py-2 font-semibold text-foreground">Type</th>
                                <th className="px-3.5 py-2 font-semibold text-foreground">Description</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {ep.params.map((param) => (
                                <tr key={param.name}>
                                  <td className="px-3.5 py-2 font-mono text-primary whitespace-nowrap">
                                    {param.name}
                                    {param.required && (
                                      <span className="ml-1.5 text-[10px] text-foreground">*</span>
                                    )}
                                  </td>
                                  <td className="px-3.5 py-2 font-mono text-muted-foreground whitespace-nowrap">
                                    {param.type}
                                  </td>
                                  <td className="px-3.5 py-2 text-muted-foreground">{param.desc}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-medium text-foreground">cURL Request</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(curlSnippet, ep.path)}
                              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                            >
                              {copiedId === ep.path ? (
                                <Check className="h-3.5 w-3.5 text-primary" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>{copiedId === ep.path ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                          <pre className="overflow-x-auto rounded-xl border border-[#2D2520] bg-[#161311] p-3.5 font-mono text-xs text-[#E8DDD1] leading-relaxed">
                            <code>{curlSnippet}</code>
                          </pre>
                        </div>

                        <div>
                          <span className="block text-xs font-medium text-foreground mb-1.5">
                            Response (200 OK)
                          </span>
                          <pre className="overflow-x-auto rounded-xl border border-[#2D2520] bg-[#161311] p-3.5 font-mono text-xs text-[#B5CDA3] leading-relaxed">
                            <code>{JSON.stringify(ep.response, null, 2)}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Simple Pricing */}
        <section id="pricing" className="mx-auto max-w-4xl px-5 sm:px-6 mt-16 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                Transparent <span className="text-primary">pay-as-you-go</span> pricing
              </h2>
              <p className="text-sm text-muted-foreground">
                Localized for {country.flag} {country.name} ({country.currency}). Pay only for successful generations. Credits never expire.
              </p>
            </div>
            <CountryCurrencySwitcher variant="full" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="text-xs font-medium text-muted-foreground">Starter · {country.name}</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                {starterCreditsFormatted}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  {country.currency === 'USD' ? 'free USD credits' : 'free ($15 USD)'}
                </span>
              </p>
              <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    {starterCreditsFormatted}
                    {country.currency !== 'USD' ? ' ($15)' : ''} free starter credits on signup
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    Pictura pi-1.0: {formatModelPrice('pi-1.0')}
                    {country.currency !== 'USD' ? ' ($0.10)' : ''} per image
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    Pictura pi-1.5 Turbo: {formatModelPrice('pi-1.5-turbo')}
                    {country.currency !== 'USD' ? ' ($0.30)' : ''} per image
                  </span>
                </li>
              </ul>
              <Link
                href="/developers/signup"
                prefetch={false}
                className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-full border border-border bg-background text-xs font-medium text-foreground hover:bg-secondary transition-colors"
              >
                Create Free Account
              </Link>
            </div>

            <div className="rounded-2xl border border-primary/50 bg-card p-6">
              <p className="text-xs font-medium text-primary">Production Scale</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                {formatUsd(30)}{' '}
                <span className="text-sm font-normal text-muted-foreground">/ 100 pi-1.5 images</span>
              </p>
              <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Prepaid balance in {country.currency} never expires</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Batch jobs up to 50 prompts &amp; pi-2.0-pro ({formatModelPrice('pi-2.0-pro')})</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Automatic multi-provider failover</span>
                </li>
              </ul>
              <Link
                href="/developers/dashboard"
                prefetch={false}
                className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
              >
                {isLoggedIn ? 'Top Up Credits' : 'Start Building'}
              </Link>
            </div>
          </div>
        </section>

        <div className="mt-16">
          <TrustedByBar />
        </div>

        {/* Bottom CTA */}
        <section className="py-12">
          <div className="mx-auto max-w-3xl px-5 text-center space-y-4">
            <PicturaIcon size={32} className="mx-auto" />
            <h2 className="text-xl font-semibold text-foreground">
              Need deeper documentation?
            </h2>
            <p className="text-sm text-muted-foreground">
              Explore full guides, real-time voice endpoints, and our OpenAPI specification in Pictura Docs.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/docs"
                prefetch={false}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background hover:opacity-90 transition-opacity"
              >
                <span>Open Documentation</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/developers/playground"
                prefetch={false}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
              >
                <span>Open Playground</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <div className="px-6 pb-16">
        <OpenSourceBanner description="The Pictura API is open source. Read the route handlers, inspect the OpenAPI schema, or open a pull request." />
      </div>
      <Footer />
    </>
  )
}
