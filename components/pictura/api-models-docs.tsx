'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, Copy, TerminalSquare } from 'lucide-react'
import { toast } from 'sonner'
import {
  ASPECT_RATIO_PRESETS,
  MODEL_DOCS,
  STYLE_PRESET_DOCS,
  buildModelSnippet,
  type DocsCodeLang,
} from '@/lib/api-docs-data'

const LANG_OPTIONS: { id: DocsCodeLang; label: string }[] = [
  { id: 'nextjs', label: 'Next.js' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'python', label: 'Python' },
  { id: 'curl', label: 'cURL' },
]

export function ApiModelsDocs() {
  const [selectedModelId, setSelectedModelId] = useState<string>('pi-1.5-turbo')
  const [codeLang, setCodeLang] = useState<DocsCodeLang>('nextjs')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [showAllStyles, setShowAllStyles] = useState(false)

  const currentModel = MODEL_DOCS.find((m) => m.id === selectedModelId) ?? MODEL_DOCS[0]
  const snippet = buildModelSnippet(currentModel.id, codeLang)

  const copyText = (text: string, id: string, label: string) => {
    navigator.clipboard.writeText(text).catch(() => {})
    setCopiedId(id)
    toast.success(label)
    setTimeout(() => setCopiedId(null), 1800)
  }

  const visibleStyles = showAllStyles ? STYLE_PRESET_DOCS : STYLE_PRESET_DOCS.slice(0, 6)

  return (
    <div className="space-y-12">
      {/* Models Guide Section */}
      <section id="models" className="scroll-mt-32 lg:scroll-mt-24 space-y-6">
        <div>
          <p className="text-xs font-medium text-primary">Models Guide</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Choosing &amp; Calling Pictura Models
          </h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Pass any model identifier in the <code className="font-mono text-foreground">model</code>{' '}
            field of your request. Image models use{' '}
            <code className="font-mono text-foreground">POST /api/v1/generate</code> (with automatic
            multi-provider failover), and audio synthesis uses{' '}
            <code className="font-mono text-foreground">POST /api/v1/audio/generate</code>.
          </p>
        </div>

        {/* At-a-Glance Comparison Matrix */}
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[660px] text-left text-xs sm:text-sm">
            <thead className="border-b border-border bg-secondary/45">
              <tr>
                <th className="px-4 py-3 font-semibold text-foreground">Model ID</th>
                <th className="px-4 py-3 font-semibold text-foreground">Modality</th>
                <th className="px-4 py-3 font-semibold text-foreground">Output</th>
                <th className="px-4 py-3 font-semibold text-foreground">Latency</th>
                <th className="px-4 py-3 font-semibold text-foreground">Cost</th>
                <th className="px-4 py-3 font-semibold text-foreground">Best For</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {MODEL_DOCS.map((model) => {
                const isSelected = model.id === selectedModelId
                return (
                  <tr
                    key={model.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-primary/[0.05]' : 'hover:bg-secondary/30'
                    }`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedModelId(model.id)}
                          className="font-mono text-xs font-semibold text-primary hover:underline text-left"
                        >
                          {model.id}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyText(model.id, `id-${model.id}`, `Copied "${model.id}"`)}
                          aria-label={`Copy model ID ${model.id}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                        >
                          {copiedId === `id-${model.id}` ? (
                            <Check className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
                          ) : (
                            <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                          )}
                        </button>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {model.name} · {model.stage}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-foreground whitespace-nowrap">
                      {model.modality}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap tabular-nums">
                      {model.defaultOutput}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap tabular-nums">
                      {model.latency}
                    </td>
                    <td className="px-4 py-3 text-xs text-foreground whitespace-nowrap tabular-nums">
                      {model.usdCost}
                      <span className="text-muted-foreground"> · {model.ngnCost}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {model.bestFor[0]}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Deep-Dive Model Inspector */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          {/* Model Selector Tab Bar */}
          <div
            className="flex items-center gap-1 overflow-x-auto border-b border-border bg-secondary/35 px-3 py-2.5 sm:px-4"
            role="tablist"
            aria-label="Inspect model specification"
          >
            {MODEL_DOCS.map((model) => {
              const active = model.id === selectedModelId
              return (
                <button
                  key={model.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedModelId(model.id)}
                  className={`min-h-[38px] rounded-xl px-3.5 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                    active
                      ? 'border-primary/40 bg-card text-foreground'
                      : 'border-transparent text-muted-foreground hover:bg-card/60 hover:text-foreground'
                  }`}
                >
                  {model.id}
                  {model.stage === 'Recommended' ? ' · Default' : model.stage === 'Beta' ? ' · Beta' : ''}
                </button>
              )
            })}
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* Header + CTA */}
            <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h3 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                    {currentModel.name}
                  </h3>
                  <span className="font-mono text-xs text-primary">{currentModel.id}</span>
                  <span className="text-xs text-muted-foreground" aria-hidden="true">·</span>
                  <span className="text-xs text-muted-foreground">{currentModel.stage}</span>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {currentModel.overview}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {currentModel.modality === 'Image' ? (
                  <Link
                    href={`/developers/playground?model=${currentModel.id}`}
                    prefetch={false}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-foreground px-4 text-xs font-medium text-background transition-opacity hover:opacity-90 whitespace-nowrap"
                  >
                    <span>Test in Playground</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                ) : (
                  <Link
                    href="/models"
                    prefetch={false}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-foreground px-4 text-xs font-medium text-background transition-opacity hover:opacity-90 whitespace-nowrap"
                  >
                    <span>Hear Beta Samples</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                )}
              </div>
            </div>

            {/* Key Specs Strip + Best For */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-4">
                <dl className="divide-y divide-border rounded-xl border border-border bg-background text-xs">
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Endpoint</dt>
                    <dd className="font-mono font-medium text-foreground">
                      POST {currentModel.endpoint}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Output Spec</dt>
                    <dd className="font-mono text-foreground tabular-nums text-right">
                      {currentModel.outputSpec}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Typical Latency</dt>
                    <dd className="font-mono text-foreground tabular-nums">{currentModel.latency}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Pricing</dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {currentModel.usdCost} / {currentModel.ngnCost}
                    </dd>
                  </div>
                </dl>

                <div>
                  <h4 className="text-xs font-semibold text-foreground mb-2">Recommended use cases</h4>
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    {currentModel.bestFor.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.75} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Model Request Code + Response */}
              <div className="lg:col-span-7 space-y-3 min-w-0">
                <div className="overflow-hidden rounded-xl border border-[#2D2520] bg-[#161311]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2">
                    <div className="flex items-center gap-1 overflow-x-auto">
                      <TerminalSquare className="mr-1 hidden h-3.5 w-3.5 text-[#E69A64] sm:block shrink-0" />
                      {LANG_OPTIONS.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setCodeLang(option.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            codeLang === option.id
                              ? 'bg-white/12 text-[#FAF8F5]'
                              : 'text-[#B7A99B] hover:text-[#FAF8F5]'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(snippet, `code-${currentModel.id}`, `Copied ${currentModel.id} example`)
                      }
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[#E8DDD1] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                    >
                      {copiedId === `code-${currentModel.id}` ? (
                        <Check className="h-3.5 w-3.5 text-[#E69A64]" strokeWidth={1.75} />
                      ) : (
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                      <span>{copiedId === `code-${currentModel.id}` ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="overflow-x-auto p-3.5">
                    <pre className="font-mono text-xs leading-relaxed text-[#E8DDD1] whitespace-pre-wrap break-words">
                      <code>{snippet}</code>
                    </pre>
                  </div>
                </div>

                <details className="rounded-xl border border-border bg-background">
                  <summary className="cursor-pointer px-3.5 py-2.5 text-xs font-medium text-foreground select-none">
                    View sample JSON response for {currentModel.id}
                  </summary>
                  <div className="overflow-x-auto border-t border-border bg-[#161311] p-3.5">
                    <pre className="font-mono text-xs leading-relaxed text-[#B5CDA3]">
                      {JSON.stringify(currentModel.sampleResponse, null, 2)}
                    </pre>
                  </div>
                </details>
              </div>
            </div>

            {/* Model Parameters Table */}
            <div>
              <h4 className="mb-2.5 text-xs font-semibold text-foreground">
                Parameters supported by <code className="font-mono text-primary">{currentModel.id}</code>
              </h4>
              <div className="overflow-x-auto rounded-xl border border-border bg-background">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="border-b border-border bg-secondary/40">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold text-foreground">Parameter</th>
                      <th className="px-3.5 py-2.5 font-semibold text-foreground">Type</th>
                      <th className="px-3.5 py-2.5 font-semibold text-foreground">Default</th>
                      <th className="px-3.5 py-2.5 font-semibold text-foreground">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {currentModel.parameters.map((param) => (
                      <tr key={param.name}>
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <span className="font-mono font-medium text-primary">{param.name}</span>
                          {param.required && (
                            <span className="ml-1.5 text-[11px] font-medium text-foreground">
                              required
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-muted-foreground whitespace-nowrap">
                          {param.type}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-muted-foreground whitespace-nowrap">
                          {param.defaultVal}
                        </td>
                        <td className="px-3.5 py-2.5 leading-relaxed text-muted-foreground">
                          {param.desc}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dimensions, Aspect Ratios & Style Presets */}
      <section id="parameters" className="scroll-mt-32 lg:scroll-mt-24 space-y-6">
        <div>
          <p className="text-xs font-medium text-primary">Request Parameters</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            Dimensions, Aspect Ratios &amp; Style Presets
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Every image model accepts either a shorthand <code className="font-mono text-foreground">size</code>{' '}
            string or explicit integer <code className="font-mono text-foreground">width</code> and{' '}
            <code className="font-mono text-foreground">height</code> values between 256 and 2048 pixels.
            When <code className="font-mono text-foreground">width</code> or{' '}
            <code className="font-mono text-foreground">height</code> is provided, it overrides{' '}
            <code className="font-mono text-foreground">size</code>.
          </p>
        </div>

        {/* Recommended Aspect Ratios */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {ASPECT_RATIO_PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="rounded-xl border border-border bg-card px-3.5 py-3 text-left"
            >
              <p className="font-mono text-sm font-semibold text-foreground tabular-nums">
                {preset.ratio}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{preset.label}</p>
              <p className="mt-2 font-mono text-[11px] text-primary tabular-nums">
                &quot;{preset.width}x{preset.height}&quot;
              </p>
            </div>
          ))}
        </div>

        {/* Style Presets Table */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between gap-3 border-b border-border bg-secondary/40 px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Built-in style keys</h3>
              <p className="text-xs text-muted-foreground">
                Pass in <code className="font-mono text-foreground">style</code> (or alias{' '}
                <code className="font-mono text-foreground">style_preset</code>) — custom strings are also accepted.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAllStyles((prev) => !prev)}
              className="text-xs font-medium text-primary hover:underline whitespace-nowrap shrink-0"
            >
              {showAllStyles ? 'Show fewer' : `Show all ${STYLE_PRESET_DOCS.length}`}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="border-b border-border bg-background">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-foreground">Key</th>
                  <th className="px-4 py-2.5 font-semibold text-foreground">Prompt Direction Appended</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleStyles.map((item) => (
                  <tr key={item.key}>
                    <td className="px-4 py-2.5 font-mono font-medium text-primary whitespace-nowrap">
                      {item.key}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground leading-relaxed">
                      {item.expansion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
