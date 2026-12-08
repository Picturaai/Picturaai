'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  ImageIcon,
  KeyRound,
  Loader2,
  Play,
  SlidersHorizontal,
  TerminalSquare,
  XCircle,
} from 'lucide-react'
import { PicturaIcon } from '@/components/pictura/pictura-logo'
import { Slider } from '@/components/ui/slider'
import {
  ASPECT_RATIO_PRESETS,
  MODEL_DOCS,
  PLAYGROUND_SAMPLE_PROMPTS,
  STYLE_PRESET_DOCS,
  buildPlaygroundSnippet,
  type DocsCodeLang,
} from '@/lib/api-docs-data'

const IMAGE_MODEL_DOCS = MODEL_DOCS.filter((m) => m.modality === 'Image')

interface GenerationResult {
  success: boolean
  httpStatus?: number
  imageUrl?: string
  error?: string
  rawPayload?: Record<string, unknown>
  generationTime: number
  model: string
  prompt: string
  width: number
  height: number
  creditsUsed?: number
  creditsRemaining?: number
  timestamp: string
}

const CODE_LANGS: { id: DocsCodeLang; label: string }[] = [
  { id: 'nextjs', label: 'Next.js' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'python', label: 'Python' },
  { id: 'curl', label: 'cURL' },
]

function PlaygroundWorkbench() {
  const searchParams = useSearchParams()

  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [prompt, setPrompt] = useState('')
  const [negativePrompt, setNegativePrompt] = useState('')
  const [model, setModel] = useState('pi-1.5-turbo')
  const [stylePreset, setStylePreset] = useState('none')
  const [width, setWidth] = useState(1024)
  const [height, setHeight] = useState(1024)

  const [mobileTab, setMobileTab] = useState<'configure' | 'result' | 'code'>('configure')
  const [outputView, setOutputView] = useState<'preview' | 'json'>('preview')
  const [codeLang, setCodeLang] = useState<DocsCodeLang>('nextjs')
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState(false)

  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<GenerationResult | null>(null)
  const [history, setHistory] = useState<GenerationResult[]>([])

  // Pre-select model when navigated via /developers/playground?model=...
  useEffect(() => {
    const requested = searchParams.get('model')
    if (requested && IMAGE_MODEL_DOCS.some((m) => m.id === requested)) {
      setModel(requested)
    }
  }, [searchParams])

  const selectedModel = useMemo(
    () => IMAGE_MODEL_DOCS.find((m) => m.id === model) ?? IMAGE_MODEL_DOCS[0],
    [model]
  )

  const activePresetId = useMemo(() => {
    const found = ASPECT_RATIO_PRESETS.find((p) => p.width === width && p.height === height)
    return found?.id ?? null
  }, [width, height])

  const codeSnippet = useMemo(
    () =>
      buildPlaygroundSnippet({
        apiKey,
        prompt,
        model,
        width,
        height,
        style: stylePreset,
        negativePrompt,
        lang: codeLang,
      }),
    [apiKey, prompt, model, width, height, stylePreset, negativePrompt, codeLang]
  )

  const handleGenerate = async () => {
    if (!apiKey.trim()) {
      toast.error('Enter your Pictura API key first')
      return
    }
    if (!prompt.trim()) {
      toast.error('Enter a prompt to generate an image')
      return
    }

    setGenerating(true)
    setMobileTab('result')
    const startTime = Date.now()

    try {
      const payload: Record<string, unknown> = {
        prompt: prompt.trim(),
        model,
        width,
        height,
      }
      if (stylePreset !== 'none') payload.style = stylePreset
      if (negativePrompt.trim()) payload.negative_prompt = negativePrompt.trim()

      const res = await fetch('/api/v1/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify(payload),
      })

      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
      const generationTime = Date.now() - startTime
      const nestedData = (data.data && typeof data.data === 'object' ? data.data : {}) as Record<
        string,
        unknown
      >
      const resolvedUrl =
        (typeof data.url === 'string' && data.url) ||
        (typeof data.image_url === 'string' && data.image_url) ||
        (typeof data.imageUrl === 'string' && data.imageUrl) ||
        (typeof nestedData.url === 'string' && nestedData.url) ||
        undefined

      const newResult: GenerationResult = {
        success: res.ok && Boolean(resolvedUrl),
        httpStatus: res.status,
        imageUrl: resolvedUrl,
        error: res.ok
          ? undefined
          : (typeof data.error === 'string' && data.error) || `Request failed (${res.status})`,
        rawPayload: data,
        generationTime,
        model,
        prompt: prompt.trim(),
        width,
        height,
        creditsUsed: typeof data.credits_used === 'number' ? data.credits_used : undefined,
        creditsRemaining:
          typeof data.credits_remaining === 'number' ? data.credits_remaining : undefined,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }

      setResult(newResult)

      if (newResult.success) {
        setHistory((prev) => [newResult, ...prev].slice(0, 8))
        toast.success(`Generated in ${(generationTime / 1000).toFixed(2)}s`)
      } else {
        toast.error(newResult.error || 'Generation failed')
      }
    } catch {
      const generationTime = Date.now() - startTime
      setResult({
        success: false,
        httpStatus: 0,
        error: 'Network error — unable to reach /api/v1/generate',
        rawPayload: { success: false, error: 'Network error' },
        generationTime,
        model,
        prompt: prompt.trim(),
        width,
        height,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      })
      toast.error('Network error')
    } finally {
      setGenerating(false)
    }
  }

  const handleCopyCode = () => {
    navigator.clipboard.writeText(codeSnippet).catch(() => {})
    setCopiedCode(true)
    toast.success('Request snippet copied')
    setTimeout(() => setCopiedCode(false), 1800)
  }

  const handleCopyUrl = () => {
    if (!result?.imageUrl) return
    navigator.clipboard.writeText(result.imageUrl).catch(() => {})
    setCopiedUrl(true)
    toast.success('Image URL copied')
    setTimeout(() => setCopiedUrl(false), 1800)
  }

  const handleDownloadImage = async () => {
    if (!result?.imageUrl) return
    try {
      const response = await fetch(result.imageUrl)
      const blob = await response.blob()
      const objectUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = `pictura-${result.model}-${Date.now()}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(objectUrl)
      toast.success('Image downloaded')
    } catch {
      toast.error('Failed to download image')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/api-docs"
              prefetch={false}
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">API Docs</span>
            </Link>
            <span className="h-4 w-px bg-border shrink-0" aria-hidden="true" />
            <div className="flex min-w-0 items-center gap-2">
              <PicturaIcon size={22} className="shrink-0" />
              <h1 className="truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
                API Playground
              </h1>
            </div>
          </div>

          <nav className="flex items-center gap-4 sm:gap-6 shrink-0" aria-label="Playground navigation">
            <Link
              href="/api-docs#models"
              prefetch={false}
              className="text-xs sm:text-sm font-medium text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap"
            >
              Model Guide
            </Link>
            <Link
              href="/developers/dashboard"
              prefetch={false}
              className="hidden sm:inline text-sm font-medium text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap"
            >
              Dashboard
            </Link>
            <span className="hidden md:inline font-mono text-xs text-muted-foreground whitespace-nowrap">
              POST /api/v1/generate
            </span>
          </nav>
        </div>

        {/* Mobile/Tablet View Switcher (keeps total sticky height <= 104px, well within 15% mobile cap) */}
        <div className="border-t border-border/80 bg-background px-4 py-2 lg:hidden">
          <div className="mx-auto grid max-w-md grid-cols-3 gap-1 rounded-xl bg-secondary/70 p-1" role="tablist" aria-label="Playground sections">
            {[
              { id: 'configure' as const, label: 'Configure' },
              { id: 'result' as const, label: result ? 'Result · 1' : 'Result' },
              { id: 'code' as const, label: 'Code' },
            ].map((tab) => {
              const active = mobileTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMobileTab(tab.id)}
                  className={`min-h-[36px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-card text-foreground border border-border'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* LEFT COLUMN: Request Builder */}
          <section
            aria-label="Request configuration"
            className={`space-y-5 lg:col-span-6 ${
              mobileTab === 'configure' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* 1. API Key */}
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="playground-api-key"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-foreground"
                >
                  <KeyRound className="h-4 w-4 text-primary" strokeWidth={1.75} />
                  API Key
                </label>
                <Link
                  href="/developers/dashboard?tab=api-keys"
                  prefetch={false}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline whitespace-nowrap"
                >
                  <span>Get a key</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>

              <div className="relative mt-3">
                <input
                  id="playground-api-key"
                  type={showKey ? 'text' : 'password'}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="pic_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-background pl-3.5 pr-11 font-mono text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Kept in browser memory only and sent as <code className="font-mono text-foreground">Authorization: Bearer</code>.
              </p>
            </div>

            {/* 2. Model Selection */}
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="playground-model"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-foreground"
                >
                  <SlidersHorizontal className="h-4 w-4 text-primary" strokeWidth={1.75} />
                  Model
                </label>
                <Link
                  href="/api-docs#models"
                  prefetch={false}
                  className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap"
                >
                  Compare all models
                </Link>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Select image model">
                {IMAGE_MODEL_DOCS.map((m) => {
                  const isSelected = m.id === model
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setModel(m.id)}
                      className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        isSelected
                          ? 'border-primary bg-primary/[0.06] text-foreground'
                          : 'border-border bg-background text-foreground hover:bg-secondary/50'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold">{m.name}</span>
                        {m.stage === 'Recommended' && (
                          <span className="text-[11px] font-medium text-primary shrink-0">Default</span>
                        )}
                      </div>
                      <span className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        {m.id} · {m.latency}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Unboxed capability metadata strip */}
              <div className="mt-3.5 border-t border-border/80 pt-3">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {selectedModel.tagline}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
                  <span className="font-mono text-foreground">{selectedModel.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedModel.outputSpec}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedModel.usdCost}</span>
                </div>
              </div>
            </div>

            {/* 3. Prompt & Style */}
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="playground-prompt" className="text-sm font-semibold text-foreground">
                    Prompt
                  </label>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {prompt.length} / 2000
                  </span>
                </div>

                {/* One-tap example prompt starters */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground mr-1">Try sample:</span>
                  {PLAYGROUND_SAMPLE_PROMPTS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        setPrompt(sample.prompt)
                        setStylePreset(sample.style)
                      }}
                      className="min-h-[32px] rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 whitespace-nowrap"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>

                <textarea
                  id="playground-prompt"
                  rows={4}
                  maxLength={2000}
                  placeholder="Describe your scene, subject, lighting, lens, and composition..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="mt-3 w-full resize-none rounded-xl border border-border bg-background p-3.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="playground-style" className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Style preset
                  </label>
                  <select
                    id="playground-style"
                    value={stylePreset}
                    onChange={(e) => setStylePreset(e.target.value)}
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="none">None (Raw prompt)</option>
                    {STYLE_PRESET_DOCS.map((preset) => (
                      <option key={preset.key} value={preset.key}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="playground-negative" className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Negative prompt (optional)
                  </label>
                  <input
                    id="playground-negative"
                    type="text"
                    placeholder="blurry text, watermark, distortion"
                    value={negativePrompt}
                    onChange={(e) => setNegativePrompt(e.target.value)}
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 4. Aspect Ratio & Dimensions */}
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">Dimensions</span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {width} × {height} px · {(width / height).toFixed(2)}:1
                </span>
              </div>

              {/* Preset ratio buttons */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {ASPECT_RATIO_PRESETS.map((preset) => {
                  const isActive = activePresetId === preset.id
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setWidth(preset.width)
                        setHeight(preset.height)
                      }}
                      className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-colors ${
                        isActive
                          ? 'border-primary bg-primary/[0.06] text-foreground'
                          : 'border-border bg-background text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        {preset.ratio}
                      </span>
                      <span className="text-[11px] leading-tight">{preset.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Fine-grain sliders stacked on mobile, side-by-side on sm+ */}
              <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Width</span>
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {width}px
                    </span>
                  </div>
                  <Slider
                    aria-label="Image width"
                    value={[width]}
                    onValueChange={([v]) => setWidth(v)}
                    min={256}
                    max={2048}
                    step={64}
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Height</span>
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {height}px
                    </span>
                  </div>
                  <Slider
                    aria-label="Image height"
                    value={[height]}
                    onValueChange={([v]) => setHeight(v)}
                    min={256}
                    max={2048}
                    step={64}
                  />
                </div>
              </div>
            </div>

            {/* 5. Primary Run Action */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating || !apiKey.trim() || !prompt.trim()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating with {selectedModel.id}...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>Run Request</span>
                  </>
                )}
              </button>
              {(!apiKey.trim() || !prompt.trim()) && (
                <p className="text-center text-xs text-muted-foreground">
                  {!apiKey.trim()
                    ? 'Enter your API key above to send a live request.'
                    : 'Write a prompt or pick one of the samples above.'}
                </p>
              )}
            </div>
          </section>

          {/* RIGHT COLUMN: Sticky Output & Live Multi-Language Code */}
          <div className="space-y-5 lg:col-span-6 lg:sticky lg:top-20">
            {/* Result Preview & JSON Inspector */}
            <section
              aria-label="Response output"
              className={`overflow-hidden rounded-2xl border border-border bg-card ${
                mobileTab === 'result' ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                    <ImageIcon className="h-4 w-4 text-primary" strokeWidth={1.75} />
                    Output
                  </span>
                  {result && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      <span className={result.success ? 'font-medium text-foreground' : 'font-medium text-destructive'}>
                        {result.httpStatus ? `${result.httpStatus}` : 'ERR'}{' '}
                        {result.success ? 'OK' : 'Failed'}
                      </span>
                      {' · '}
                      {(result.generationTime / 1000).toFixed(2)}s
                    </span>
                  )}
                </div>

                {/* Output view toggle */}
                <div className="inline-flex items-center rounded-lg bg-secondary/70 p-0.5">
                  <button
                    type="button"
                    onClick={() => setOutputView('preview')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      outputView === 'preview'
                        ? 'bg-card text-foreground border border-border'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputView('json')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      outputView === 'json'
                        ? 'bg-card text-foreground border border-border'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    JSON
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                {outputView === 'json' ? (
                  <div className="overflow-x-auto rounded-xl border border-[#2D2520] bg-[#161311] p-4">
                    <pre className="font-mono text-xs leading-relaxed text-[#B5CDA3]">
                      {JSON.stringify(
                        result?.rawPayload ?? selectedModel.sampleResponse,
                        null,
                        2
                      )}
                    </pre>
                    {!result && (
                      <p className="mt-3 border-t border-white/10 pt-2.5 font-sans text-[11px] text-[#B7A99B]">
                        Sample response schema for {selectedModel.id}. Run a request to inspect live output.
                      </p>
                    )}
                  </div>
                ) : generating ? (
                  <div className="flex aspect-square max-h-[420px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-border bg-secondary/35 p-6 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Generating with {selectedModel.name}
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                        {width} × {height} px
                      </p>
                    </div>
                  </div>
                ) : result?.success && result.imageUrl ? (
                  <div className="space-y-4">
                    <div className="relative mx-auto aspect-square max-h-[440px] w-full overflow-hidden rounded-xl border border-border bg-secondary/30">
                      <Image
                        src={result.imageUrl}
                        alt={result.prompt}
                        fill
                        className="object-contain"
                        unoptimized
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                      <span className="font-mono text-foreground">
                        {result.model} · {result.width}×{result.height}
                      </span>
                      {typeof result.creditsRemaining === 'number' && (
                        <span>Balance remaining: {result.creditsRemaining}</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleDownloadImage}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 whitespace-nowrap"
                      >
                        <Download className="h-4 w-4" strokeWidth={1.75} />
                        <span>Download PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 whitespace-nowrap"
                      >
                        {copiedUrl ? (
                          <Check className="h-4 w-4 text-primary" strokeWidth={1.75} />
                        ) : (
                          <Copy className="h-4 w-4" strokeWidth={1.75} />
                        )}
                        <span>{copiedUrl ? 'Copied URL' : 'Copy URL'}</span>
                      </button>
                    </div>
                  </div>
                ) : result?.error ? (
                  <div className="flex aspect-square max-h-[380px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/[0.04] p-6 text-center">
                    <XCircle className="h-8 w-8 text-destructive" strokeWidth={1.75} />
                    <div className="max-w-sm">
                      <p className="text-sm font-semibold text-foreground">Request returned {result.httpStatus || 'an error'}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {result.error}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleGenerate}
                        className="inline-flex h-9 items-center justify-center rounded-xl bg-foreground px-4 text-xs font-medium text-background transition-opacity hover:opacity-90 whitespace-nowrap"
                      >
                        Try Again
                      </button>
                      <button
                        type="button"
                        onClick={() => setOutputView('json')}
                        className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 whitespace-nowrap"
                      >
                        Inspect JSON
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] sm:aspect-square max-h-[380px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-background p-6 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card text-primary">
                      <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <div className="max-w-xs">
                      <p className="text-sm font-semibold text-foreground">Ready to test {selectedModel.id}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Configure your prompt, dimensions, and API key to run a live call against{' '}
                        <code className="font-mono text-foreground">/api/v1/generate</code>.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Session History Strip */}
              {history.length > 0 && (
                <div className="border-t border-border px-4 py-3.5 sm:px-5">
                  <p className="mb-2.5 text-xs font-medium text-muted-foreground">
                    Session history ({history.length})
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {history.map((item, idx) => (
                      <button
                        key={`${item.timestamp}-${idx}`}
                        type="button"
                        onClick={() => {
                          setResult(item)
                          setOutputView('preview')
                        }}
                        className="relative aspect-square overflow-hidden rounded-lg border border-border bg-secondary/40 transition-colors hover:border-primary"
                        aria-label={`View generation ${idx + 1} (${item.model})`}
                      >
                        {item.imageUrl && (
                          <Image
                            src={item.imageUrl}
                            alt={item.prompt}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Live Multi-Language Code Snippet */}
            <section
              aria-label="Code snippet"
              className={`overflow-hidden rounded-2xl border border-border bg-card ${
                mobileTab === 'code' ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5 sm:px-5">
                <div className="flex items-center gap-1 overflow-x-auto">
                  <TerminalSquare className="mr-1.5 hidden h-4 w-4 text-primary sm:block shrink-0" strokeWidth={1.75} />
                  {CODE_LANGS.map((tab) => {
                    const active = codeLang === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setCodeLang(tab.id)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-secondary text-foreground'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {tab.label}
                      </button>
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 whitespace-nowrap shrink-0"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
                  ) : (
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="overflow-x-auto bg-[#161311] p-4">
                <pre className="font-mono text-xs leading-relaxed text-[#E8DDD1] whitespace-pre-wrap break-words">
                  <code>{codeSnippet}</code>
                </pre>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function APIPlaygroundPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <PlaygroundWorkbench />
    </Suspense>
  )
}
