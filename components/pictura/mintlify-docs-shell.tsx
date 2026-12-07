'use client'

import React, { useState, useMemo, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Search,
  Copy,
  Check,
  Download,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  ArrowUpRight,
  BookOpen,
  FileCode2,
  Blocks,
  History,
  Info,
  AlertTriangle,
  Play,
  Loader2,
  ThumbsUp,
  ThumbsDown,
  Image as ImageIcon,
  Clapperboard,
  Mic,
  Code2,
  KeyRound,
  Lock,
  Layers,
  Terminal,
  FileText,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { PicturaLogo } from './pictura-logo'
import { CountryCurrencySwitcher } from './country-currency-switcher'
import { useGeoPricing } from '@/hooks/use-geo-pricing'
import {
  DOC_TABS,
  MINTLIFY_DOC_PAGES,
  buildEndpointSnippets,
  filterMintlifyPages,
  getAdjacentPages,
  serializeDocPageToMarkdown,
  type DocCardItem,
  type DocEndpointPlayground,
  type MintlifyDocPage,
  type MintlifyTabId,
} from '@/lib/mintlify-docs-catalog'

const TAB_ICONS: Record<MintlifyTabId, React.ComponentType<{ className?: string }>> = {
  guides: BookOpen,
  'api-reference': FileCode2,
  'sdks-models': Blocks,
  changelog: History,
}

const CARD_ICONS: Record<DocCardItem['icon'], React.ComponentType<{ className?: string }>> = {
  image: ImageIcon,
  video: Clapperboard,
  mic: Mic,
  code: Code2,
  key: KeyRound,
  lock: Lock,
  layers: Layers,
  terminal: Terminal,
}

interface LiveResponseState {
  status: number
  latencyMs: number
  body: string
  audioUrl?: string
  ok: boolean
}

function EndpointPlaygroundPanel({
  playground,
  copiedId,
  onCopy,
}: {
  playground: DocEndpointPlayground
  copiedId: string | null
  onCopy: (text: string, id: string, label?: string) => void
}) {
  const [apiKey, setApiKey] = useState('')
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    for (const f of playground.fields) initial[f.name] = f.defaultValue
    return initial
  })
  const [snippetLang, setSnippetLang] = useState<'curl' | 'typescript' | 'python' | 'go'>('curl')
  const [selectedStatus, setSelectedStatus] = useState<number>(
    playground.responseExamples[0]?.status ?? 200
  )
  const [running, setRunning] = useState(false)
  const [liveResponse, setLiveResponse] = useState<LiveResponseState | null>(null)
  const [activeRespView, setActiveRespView] = useState<'example' | 'live'>('example')

  // Reset form values whenever the endpoint changes
  useEffect(() => {
    const next: Record<string, string> = {}
    for (const f of playground.fields) next[f.name] = f.defaultValue
    setValues(next)
    setSelectedStatus(playground.responseExamples[0]?.status ?? 200)
    setLiveResponse(null)
    setActiveRespView('example')
  }, [playground])

  const snippets = useMemo(
    () => buildEndpointSnippets(playground, values, apiKey),
    [playground, values, apiKey]
  )

  const handleSendLiveRequest = async () => {
    if (playground.contentType === 'multipart/form-data') {
      toast.info('Upload an audio file in Voice Studio (/voice) to test multipart endpoints.')
      return
    }
    setRunning(true)
    const started = performance.now()
    try {
      const payload: Record<string, unknown> = {}
      for (const field of playground.fields) {
        const raw = (values[field.name] ?? '').trim()
        if (!raw) continue
        if (field.name === 'prompts') {
          payload[field.name] = raw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        } else if (field.type === 'number') {
          const n = Number(raw)
          payload[field.name] = Number.isFinite(n) ? n : raw
        } else {
          payload[field.name] = raw
        }
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (playground.requiresAuth && apiKey.trim()) {
        headers.Authorization = `Bearer ${apiKey.trim()}`
      }

      const res = await fetch(playground.path, {
        method: playground.method,
        headers,
        body: JSON.stringify(payload),
      })

      const latencyMs = Math.round(performance.now() - started)
      const contentType = res.headers.get('content-type') || ''

      if (contentType.includes('audio/')) {
        const blob = await res.blob()
        const audioUrl = URL.createObjectURL(blob)
        setLiveResponse({
          status: res.status,
          latencyMs,
          body: `HTTP ${res.status} · ${contentType} (${Math.round(blob.size / 1024)} KB)`,
          audioUrl,
          ok: res.ok,
        })
      } else {
        const text = await res.text()
        let formatted = text
        try {
          formatted = JSON.stringify(JSON.parse(text), null, 2)
        } catch {
          // keep raw text
        }
        setLiveResponse({
          status: res.status,
          latencyMs,
          body: formatted,
          ok: res.ok,
        })
      }
      setActiveRespView('live')
    } catch (err) {
      const latencyMs = Math.round(performance.now() - started)
      setLiveResponse({
        status: 0,
        latencyMs,
        body: JSON.stringify(
          { error: err instanceof Error ? err.message : 'Network request failed' },
          null,
          2
        ),
        ok: false,
      })
      setActiveRespView('live')
    } finally {
      setRunning(false)
    }
  }

  const activeExample =
    playground.responseExamples.find((r) => r.status === selectedStatus) ||
    playground.responseExamples[0]

  return (
    <div className="space-y-4">
      {/* Live Interactive Request Builder Card */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/45 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 rounded-md bg-primary/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
              {playground.method}
            </span>
            <code className="truncate font-mono text-xs text-foreground">{playground.path}</code>
          </div>
          <span className="shrink-0 rounded-full border border-border bg-background px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
            Try It
          </span>
        </div>

        <div className="space-y-3.5 p-4">
          {playground.requiresAuth && (
            <div className="space-y-1">
              <label className="flex items-center justify-between text-xs font-medium text-foreground">
                <span className="font-mono">Authorization</span>
                <span className="text-[11px] text-muted-foreground">Bearer pic_...</span>
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="pic_live_xxxxxxxxxxxxxxxx"
                className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary"
              />
            </div>
          )}

          {playground.fields.map((field) => (
            <div key={field.name} className="space-y-1">
              <label className="flex items-center justify-between text-xs font-medium text-foreground">
                <span className="font-mono">
                  {field.label}
                  {field.required && <span className="ml-1 text-primary">*</span>}
                </span>
                <span className="text-[10px] text-muted-foreground">{field.type}</span>
              </label>
              {field.type === 'textarea' ? (
                <textarea
                  rows={2}
                  value={values[field.name] ?? ''}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary resize-none"
                />
              ) : field.type === 'select' && field.options ? (
                <select
                  value={values[field.name] ?? field.defaultValue}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono text-xs text-foreground focus:outline-none focus:border-primary"
                >
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type === 'number' ? 'number' : 'text'}
                  step={field.name === 'speed' ? '0.1' : '1'}
                  value={values[field.name] ?? ''}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary"
                />
              )}
            </div>
          ))}

          <button
            type="button"
            disabled={running}
            onClick={handleSendLiveRequest}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary h-10 px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {running ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Sending request...</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Send Request</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Synced Request Code Snippets */}
      <div className="overflow-hidden rounded-2xl border border-[#2D2520] bg-[#161311]">
        <div className="flex items-center justify-between gap-2 border-b border-[#2D2520] px-3 py-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(['curl', 'typescript', 'python', 'go'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setSnippetLang(lang)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  snippetLang === lang
                    ? 'bg-[#2D2520] text-[#FAF8F5]'
                    : 'text-[#A89B8F] hover:text-[#FAF8F5]'
                }`}
              >
                {lang === 'curl'
                  ? 'cURL'
                  : lang === 'typescript'
                    ? 'TypeScript'
                    : lang === 'python'
                      ? 'Python'
                      : 'Go'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onCopy(snippets[snippetLang], `pg-${playground.path}-${snippetLang}`)}
            className="inline-flex items-center gap-1 text-[11px] text-[#C7B8A8] hover:text-white shrink-0"
          >
            {copiedId === `pg-${playground.path}-${snippetLang}` ? (
              <Check className="h-3.5 w-3.5 text-[#D8915C]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedId === `pg-${playground.path}-${snippetLang}` ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <pre className="max-h-60 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-[#E8DDD1]">
          <code>{snippets[snippetLang]}</code>
        </pre>
      </div>

      {/* Response Tabs (200 / 401 / 429 + Live Output) */}
      <div className="overflow-hidden rounded-2xl border border-[#2D2520] bg-[#161311]">
        <div className="flex items-center justify-between gap-2 border-b border-[#2D2520] px-3 py-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {playground.responseExamples.map((ex) => {
              const isSelected = activeRespView === 'example' && selectedStatus === ex.status
              return (
                <button
                  key={ex.status}
                  type="button"
                  onClick={() => {
                    setSelectedStatus(ex.status)
                    setActiveRespView('example')
                  }}
                  className={`rounded-lg px-2 py-1 font-mono text-[11px] font-medium transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#2D2520] text-[#FAF8F5]'
                      : 'text-[#A89B8F] hover:text-[#FAF8F5]'
                  }`}
                >
                  {ex.status}
                </button>
              )
            })}
            {liveResponse && (
              <button
                type="button"
                onClick={() => setActiveRespView('live')}
                className={`rounded-lg px-2 py-1 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  activeRespView === 'live'
                    ? 'bg-[#C87941] text-white'
                    : 'text-[#D8915C] hover:text-white'
                }`}
              >
                Live ({liveResponse.status || 'ERR'} · {liveResponse.latencyMs}ms)
              </button>
            )}
          </div>
          <span className="text-[10px] font-mono text-[#A89B8F] shrink-0">Response</span>
        </div>

        {activeRespView === 'live' && liveResponse ? (
          <div className="p-4 space-y-3">
            {liveResponse.audioUrl && (
              <audio controls src={liveResponse.audioUrl} className="w-full h-9" />
            )}
            <pre
              className={`max-h-60 overflow-auto font-mono text-[11px] leading-relaxed ${
                liveResponse.ok ? 'text-[#B5CDA3]' : 'text-[#F4A582]'
              }`}
            >
              <code>{liveResponse.body}</code>
            </pre>
          </div>
        ) : (
          <pre className="max-h-60 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-[#B5CDA3]">
            <code>{activeExample?.body}</code>
          </pre>
        )}
      </div>
    </div>
  )
}

function renderMixedTitle(title: string) {
  const words = title.split(' ')
  if (words.length <= 1) {
    return <span className="text-primary">{title}</span>
  }
  const last = words[words.length - 1]
  const rest = words.slice(0, -1).join(' ')
  return (
    <>
      {rest} <span className="text-primary">{last}</span>
    </>
  )
}

function CardVisualHeader({ card }: { card: DocCardItem }) {
  if (card.icon === 'image') {
    return (
      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#EFE7DC]">
        <img
          src="/images/deck-architecture.jpg"
          alt="Pictura image synthesis preview"
          className="h-full w-full object-cover"
        />
        {card.badge && (
          <span className="absolute right-3 top-3 rounded-full bg-card/95 border border-border px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
            {card.badge}
          </span>
        )}
      </div>
    )
  }

  if (card.icon === 'video') {
    return (
      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#EFE7DC]">
        <img
          src="/videos/picturagen-animated-poster.jpg"
          alt="PicturaGen v2.5 animated video preview"
          className="h-full w-full object-cover"
        />
        {card.badge && (
          <span className="absolute right-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
            {card.badge}
          </span>
        )}
      </div>
    )
  }

  if (card.icon === 'mic') {
    return (
      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#F4ECE1] flex items-center justify-center p-4">
        <svg viewBox="0 0 320 140" className="h-full w-full" aria-hidden="true">
          <rect x="12" y="12" width="296" height="116" rx="16" fill="#FAF8F5" stroke="#DFD2C3" strokeWidth="1.5" />
          <path
            d="M36 74 C64 24, 92 120, 120 70 C148 20, 176 118, 204 68 C232 22, 260 112, 284 70"
            fill="none"
            stroke="#C87941"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M36 74 C64 44, 92 102, 120 70 C148 40, 176 98, 204 68 C232 42, 260 94, 284 70"
            fill="none"
            stroke="#1B1613"
            strokeWidth="1.4"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          <circle cx="120" cy="70" r="5" fill="#C87941" />
          <circle cx="204" cy="68" r="5" fill="#1B1613" />
        </svg>
        {card.badge && (
          <span className="absolute right-3 top-3 rounded-full bg-card border border-border px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
            {card.badge}
          </span>
        )}
      </div>
    )
  }

  // Editorial illustrated code/API node graphic for quickstart, SDKs, /llms.txt, OpenAPI
  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#1B1613] flex items-center justify-center p-4">
      <svg viewBox="0 0 320 140" className="h-full w-full" aria-hidden="true">
        <rect x="14" y="14" width="292" height="112" rx="14" fill="#231D19" stroke="#3A3029" strokeWidth="1.5" />
        <circle cx="34" cy="30" r="3.5" fill="#D96B52" />
        <circle cx="47" cy="30" r="3.5" fill="#DDA853" />
        <circle cx="60" cy="30" r="3.5" fill="#7BA87A" />
        <line x1="14" y1="44" x2="306" y2="44" stroke="#332A24" strokeWidth="1" />
        <rect x="30" y="58" width="58" height="7" rx="3.5" fill="#C87941" />
        <rect x="96" y="58" width="118" height="7" rx="3.5" fill="#E8DDD1" fillOpacity="0.8" />
        <rect x="30" y="76" width="90" height="7" rx="3.5" fill="#B5CDA3" fillOpacity="0.85" />
        <rect x="128" y="76" width="84" height="7" rx="3.5" fill="#A89B8F" fillOpacity="0.5" />
        <rect x="30" y="94" width="144" height="7" rx="3.5" fill="#E8DDD1" fillOpacity="0.55" />
        <rect x="236" y="64" width="52" height="36" rx="8" fill="#C87941" fillOpacity="0.18" stroke="#C87941" strokeWidth="1.5" />
        <path d="M255 82 L261 88 L272 76" fill="none" stroke="#D8915C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {card.badge && (
        <span className="absolute right-3 top-3 rounded-full bg-[#2A231E] border border-[#443830] px-2.5 py-0.5 text-[11px] font-semibold text-[#F5EFE8]">
          {card.badge}
        </span>
      )}
    </div>
  )
}

export function MintlifyDocsShell() {
  const { country, formatModelPrice, starterCreditsFormatted } = useGeoPricing()
  const [activeSlug, setActiveSlug] = useState<string>('index')
  const [activeTab, setActiveTab] = useState<MintlifyTabId>('guides')
  const [docVersion, setDocVersion] = useState<'v2.5' | 'v1.0'>('v2.5')
  const [versionMenuOpen, setVersionMenuOpen] = useState(false)
  const [bannerDismissed, setBannerDismissed] = useState(false)

  // Command Search Modal (⌘K)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSearchIdx, setSelectedSearchIdx] = useState(0)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Contextual Actions Menu & Raw Markdown Modal
  const [contextMenuOpen, setContextMenuOpen] = useState(false)
  const [rawMarkdownOpen, setRawMarkdownOpen] = useState(false)

  // Mobile Nav, Copy feedback, Code tabs, Accordions, Page Feedback
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [codeLangBySection, setCodeLangBySection] = useState<Record<string, string>>({})
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({})
  const [feedbackBySlug, setFeedbackBySlug] = useState<Record<string, 'yes' | 'no'>>({})

  const activePage: MintlifyDocPage =
    MINTLIFY_DOC_PAGES.find((p) => p.slug === activeSlug) || MINTLIFY_DOC_PAGES[0]

  const searchResults = useMemo(() => filterMintlifyPages(searchQuery), [searchQuery])

  const groupedSidebar = useMemo(() => {
    const pagesForTab = MINTLIFY_DOC_PAGES.filter((p) => p.tab === activeTab)
    const groups = new Map<string, MintlifyDocPage[]>()
    for (const p of pagesForTab) {
      const list = groups.get(p.group) || []
      list.push(p)
      groups.set(p.group, list)
    }
    return Array.from(groups.entries())
  }, [activeTab])

  const { prev, next } = useMemo(() => getAdjacentPages(activePage.slug), [activePage.slug])

  // Global ⌘K / Ctrl+K shortcut for Command Search Modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((open) => !open)
      } else if (e.key === 'Escape') {
        setSearchOpen(false)
        setContextMenuOpen(false)
        setVersionMenuOpen(false)
        setRawMarkdownOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (searchOpen) {
      setSelectedSearchIdx(0)
      setTimeout(() => searchInputRef.current?.focus(), 20)
    }
  }, [searchOpen])

  const selectPage = (page: MintlifyDocPage) => {
    setActiveSlug(page.slug)
    setActiveTab(page.tab)
    setSearchOpen(false)
    setSearchQuery('')
    setMobileNavOpen(false)
    setContextMenuOpen(false)
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const selectPageBySlug = (slug: string) => {
    const target = MINTLIFY_DOC_PAGES.find((p) => p.slug === slug)
    if (target) selectPage(target)
  }

  const copyText = (text: string, id: string, label = 'Copied to clipboard') => {
    navigator.clipboard.writeText(text).catch(() => {})
    setCopiedId(id)
    toast.success(label)
    setTimeout(() => setCopiedId(null), 1800)
  }

  const handleTabSwitch = (nextTab: MintlifyTabId) => {
    setActiveTab(nextTab)
    const firstInTab = MINTLIFY_DOC_PAGES.find((p) => p.tab === nextTab)
    if (firstInTab) setActiveSlug(firstInTab.slug)
  }

  const toggleAccordion = (key: string) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const hasPlayground = Boolean(activePage.playground)
  const showPipelineIllustration =
    activePage.slug === 'models' ||
    activePage.slug === 'video-api' ||
    activePage.slug === 'api-reference/introduction'

  const sidebarList = (
    <nav aria-label="Documentation navigation" className="space-y-6 py-5 px-4">
      {groupedSidebar.map(([groupName, pages]) => (
        <div key={groupName} className="space-y-1">
          <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            {groupName}
          </p>
          {pages.map((page) => {
            const isCurrent = page.slug === activePage.slug
            return (
              <button
                key={page.slug}
                type="button"
                onClick={() => selectPage(page)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-colors ${
                  isCurrent
                    ? 'bg-primary/12 text-primary font-semibold'
                    : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground'
                }`}
              >
                <span className="truncate">{page.title}</span>
                {page.method ? (
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      page.method === 'POST'
                        ? 'bg-primary/15 text-primary'
                        : 'bg-secondary text-foreground'
                    }`}
                  >
                    {page.method}
                  </span>
                ) : page.badge ? (
                  <span className="shrink-0 rounded-full border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {page.badge}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      ))}

      {/* Machine Index & OpenAPI Card */}
      <div className="rounded-2xl border border-border bg-secondary/45 p-4 space-y-2.5">
        <p className="text-xs font-semibold text-foreground">Developer Specs</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Load Pictura directly into your IDE, SDK generator, or AI coding workflow.
        </p>
        <div className="flex flex-col gap-1.5 pt-1">
          <a
            href="/api/docs/openapi"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-between text-xs font-medium text-primary hover:underline"
          >
            <span>OpenAPI 3.1 JSON</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href="/llms.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-between text-xs font-medium text-foreground hover:text-primary"
          >
            <span>/llms.txt index</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Dismissible Release Announcement Banner */}
      {!bannerDismissed && (
        <div className="border-b border-primary/25 bg-primary/8 px-4 py-2 text-xs text-foreground">
          <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                v2.5
              </span>
              <p className="truncate">
                PicturaGen HD Video, Pictura Voice S3 Pro, and pi-2.0 Pro APIs are live.
              </p>
              <button
                type="button"
                onClick={() => selectPageBySlug('changelog')}
                className="hidden sm:inline-flex items-center gap-0.5 font-semibold text-primary hover:underline shrink-0"
              >
                <span>Read release notes</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement banner"
              className="shrink-0 rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Premium Two-Tier Sticky Documentation Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          {/* Left: Mobile Drawer + Brand + Version Switcher */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open documentation menu"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground shrink-0"
            >
              <Menu className="h-4 w-4" />
            </button>

            <Link href="/" prefetch={false} className="flex items-center gap-2 shrink-0">
              <PicturaLogo size="sm" />
              <span className="text-sm font-medium text-muted-foreground hidden sm:inline">
                Docs
              </span>
            </Link>

            {/* Version Switcher */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setVersionMenuOpen((v) => !v)}
                aria-label="Select API documentation version"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-secondary transition-colors"
              >
                <span>{docVersion}</span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>
              {versionMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-44 rounded-2xl border border-border bg-card p-1.5 z-50">
                  {(['v2.5', 'v1.0'] as const).map((ver) => (
                    <button
                      key={ver}
                      type="button"
                      onClick={() => {
                        setDocVersion(ver)
                        setVersionMenuOpen(false)
                        toast.success(`Switched docs view to ${ver}`)
                      }}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs hover:bg-secondary text-left"
                    >
                      <span className="font-medium text-foreground">
                        {ver === 'v2.5' ? 'v2.5 (Latest)' : 'v1.0 (Legacy)'}
                      </span>
                      {docVersion === ver && <Check className="h-3.5 w-3.5 text-primary" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Center/Right: ⌘K Search Trigger + Country Switcher + Primary Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 sm:flex-1 justify-end sm:max-w-lg min-w-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search documentation"
              className="flex items-center justify-center sm:justify-between gap-2 h-9 w-9 sm:w-auto sm:flex-1 sm:max-w-[260px] rounded-full border border-border bg-card sm:px-3 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors shrink-0"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline truncate">Search docs, endpoints...</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center rounded-md border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground">
                ⌘K
              </kbd>
            </button>

            <CountryCurrencySwitcher variant="compact" />

            <Link
              href="/developers/playground"
              prefetch={false}
              className="hidden md:inline-flex items-center rounded-full border border-border bg-card px-3.5 h-9 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap shrink-0"
            >
              Playground
            </Link>
            <Link
              href="/developers/dashboard"
              prefetch={false}
              className="hidden sm:inline-flex items-center rounded-full bg-primary px-4 h-9 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Dashboard
            </Link>
          </div>
        </div>

        {/* Second Tier: 4 Top-Level Navigation Tabs */}
        <div className="border-t border-border/70">
          <div
            role="tablist"
            aria-label="Documentation sections"
            className="mx-auto max-w-[1440px] px-4 sm:px-6 flex items-center gap-1 sm:gap-2 overflow-x-auto"
          >
            {DOC_TABS.map((tab) => {
              const Icon = TAB_ICONS[tab.id]
              const isSelected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleTabSwitch(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-2.5 text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'text-primary font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                  {isSelected && (
                    <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-76 max-w-[84vw] h-full bg-card border-r border-border overflow-y-auto">
            <div className="h-15 px-4 border-b border-border flex items-center justify-between">
              <PicturaLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close documentation menu"
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarList}
          </div>
          <button
            type="button"
            aria-label="Close sidebar overlay"
            onClick={() => setMobileNavOpen(false)}
            className="flex-1 bg-foreground/25"
          />
        </div>
      )}

      {/* Command Search Modal (⌘K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-foreground/35 px-4 pt-16 sm:pt-24"
          onClick={() => setSearchOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search documentation"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card"
          >
            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSelectedSearchIdx(0)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setSelectedSearchIdx((i) => Math.min(i + 1, Math.max(searchResults.length - 1, 0)))
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setSelectedSearchIdx((i) => Math.max(i - 1, 0))
                  } else if (e.key === 'Enter' && searchResults[selectedSearchIdx]) {
                    e.preventDefault()
                    selectPage(searchResults[selectedSearchIdx])
                  }
                }}
                placeholder="Search Pictura guides, models, or endpoints..."
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {searchResults.length === 0 ? (
                <p className="px-3 py-8 text-center text-xs text-muted-foreground">
                  No matching pages found for &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                searchResults.map((result, idx) => (
                  <button
                    key={result.slug}
                    type="button"
                    onClick={() => selectPage(result)}
                    onMouseEnter={() => setSelectedSearchIdx(idx)}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      idx === selectedSearchIdx ? 'bg-secondary' : 'hover:bg-secondary/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{result.title}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {result.group} · {result.description}
                      </p>
                    </div>
                    {result.method && (
                      <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                        {result.method}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Raw Markdown Preview Modal */}
      {rawMarkdownOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/35 p-4"
          onClick={() => setRawMarkdownOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Raw Markdown view"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="font-mono text-xs font-semibold text-foreground">
                {activePage.mdxPath}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      serializeDocPageToMarkdown(activePage),
                      'raw-md-copy',
                      'Copied Markdown'
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground hover:bg-secondary"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => setRawMarkdownOpen(false)}
                  aria-label="Close Markdown modal"
                  className="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <pre className="max-h-[70vh] overflow-auto bg-[#161311] p-4 font-mono text-xs leading-relaxed text-[#E8DDD1]">
              <code>{serializeDocPageToMarkdown(activePage)}</code>
            </pre>
          </div>
        </div>
      )}

      {/* Adaptive 3-Column Documentation Body */}
      <div
        className={`mx-auto max-w-[1440px] w-full flex-1 grid grid-cols-1 lg:grid-cols-[256px_minmax(0,1fr)] ${
          hasPlayground
            ? 'xl:grid-cols-[256px_minmax(0,1fr)_420px]'
            : 'xl:grid-cols-[256px_minmax(0,1fr)_220px]'
        }`}
      >
        {/* Left Navigation Sidebar */}
        <aside className="hidden lg:block border-r border-border sticky top-[104px] h-[calc(100vh-104px)] overflow-y-auto">
          {sidebarList}
        </aside>

        {/* Center Article Body */}
        <main className="min-w-0 px-4 sm:px-8 lg:px-10 py-7 sm:py-10 max-w-4xl w-full mx-auto space-y-10">
          {/* Illustrated Editorial Hero Landing Banner on Introduction Page */}
          {activePage.slug === 'index' ? (
            <section className="overflow-hidden rounded-3xl border border-border bg-card">
              <div className="grid grid-cols-1 md:grid-cols-12 items-center">
                <div className="md:col-span-6 p-6 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      Pictura Developer Docs · v2.5
                    </span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-[1.12] text-balance">
                    Build creative apps with{' '}
                    <span className="text-primary">Pictura APIs</span>
                  </h1>

                  <p className="text-sm sm:text-[15px] leading-relaxed text-muted-foreground">
                    One unified REST platform for high-resolution image generation, PicturaGen HD
                    video, expressive real-time speech, and privacy-first CAPTCHA.
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => selectPageBySlug('quickstart')}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 text-xs sm:text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      <span>Start Quickstart</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => selectPageBySlug('api-reference/endpoint/generate')}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-background px-5 text-xs sm:text-sm font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5 text-primary fill-current" />
                      <span>Try Live API</span>
                    </button>
                  </div>
                </div>

                <div className="md:col-span-6 h-full border-t md:border-t-0 md:border-l border-border bg-[#FAF8F5]">
                  <img
                    src="/images/docs/docs-hero.jpg"
                    alt="Pictura developer platform illustration showing image frames, cinema reel, and acoustic waveforms"
                    className="h-full w-full object-cover aspect-[16/10] md:aspect-auto md:min-h-[300px]"
                  />
                </div>
              </div>

              {/* Clean bottom metadata & Contextual Actions strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-secondary/30 px-6 py-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                  <span>
                    <strong className="font-semibold text-primary">{starterCreditsFormatted}</strong> free credits ({country.flag} {country.currency})
                  </span>
                  <span>
                    <strong className="font-semibold text-foreground">pi-1.0</strong> {formatModelPrice('pi-1.0')}
                  </span>
                  <span>
                    <strong className="font-semibold text-foreground">pi-1.5</strong> {formatModelPrice('pi-1.5-turbo')}
                  </span>
                  <span>
                    <strong className="font-semibold text-foreground">1280×720</strong> HD Video
                  </span>
                </div>

                {/* Split Contextual Actions Button */}
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        serializeDocPageToMarkdown(activePage),
                        `md-${activePage.slug}`,
                        'Copied page as Markdown'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-l-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
                  >
                    {copiedId === `md-${activePage.slug}` ? (
                      <Check className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                    <span>Copy page</span>
                  </button>
                  <button
                    type="button"
                    aria-label="More page actions"
                    aria-expanded={contextMenuOpen}
                    onClick={() => setContextMenuOpen((open) => !open)}
                    className="inline-flex items-center justify-center rounded-r-full border border-l-0 border-border bg-card px-2 py-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  {contextMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-border bg-card p-1.5 z-40">
                      <button
                        type="button"
                        onClick={() => {
                          copyText(
                            serializeDocPageToMarkdown(activePage),
                            `md-menu-${activePage.slug}`,
                            'Copied Markdown for AI assistants'
                          )
                          setContextMenuOpen(false)
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-foreground hover:bg-secondary"
                      >
                        <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Copy as Markdown</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRawMarkdownOpen(true)
                          setContextMenuOpen(false)
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-foreground hover:bg-secondary"
                      >
                        <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>View raw Markdown</span>
                      </button>
                      <a
                        href="/llms.txt"
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setContextMenuOpen(false)}
                        className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs text-foreground hover:bg-secondary"
                      >
                        <span className="flex items-center gap-2">
                          <Terminal className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Open /llms.txt</span>
                        </span>
                        <ExternalLink className="h-3 w-3 text-muted-foreground" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          copyText(
                            'https://picturaai.sbs/api/docs/openapi',
                            'mcp-url',
                            'Copied MCP / OpenAPI spec URL'
                          )
                          setContextMenuOpen(false)
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-foreground hover:bg-secondary"
                      >
                        <Code2 className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Copy MCP Server URL</span>
                      </button>
                      <a
                        href="/api/docs/openapi"
                        download="pictura-openapi.json"
                        onClick={() => setContextMenuOpen(false)}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-foreground hover:bg-secondary"
                      >
                        <Download className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Download OpenAPI 3.1</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : (
            /* Standard Page Header + Split Contextual Actions Menu */
            <div className="space-y-4 border-b border-border pb-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span className="text-primary">{activePage.group}</span>
                  <span className="text-muted-foreground">/</span>
                  <span className="font-mono text-muted-foreground">{activePage.mdxPath}</span>
                </div>

                {/* Split Contextual Actions Button */}
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        serializeDocPageToMarkdown(activePage),
                        `md-${activePage.slug}`,
                        'Copied page as Markdown'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-l-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
                  >
                    {copiedId === `md-${activePage.slug}` ? (
                      <Check className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                    <span>Copy page</span>
                  </button>
                  <button
                    type="button"
                    aria-label="More page actions"
                    aria-expanded={contextMenuOpen}
                    onClick={() => setContextMenuOpen((open) => !open)}
                    className="inline-flex items-center justify-center rounded-r-full border border-l-0 border-border bg-card px-2 py-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  {contextMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-border bg-card p-1.5 z-40">
                      <button
                        type="button"
                        onClick={() => {
                          copyText(
                            serializeDocPageToMarkdown(activePage),
                            `md-menu-${activePage.slug}`,
                            'Copied Markdown for AI assistants'
                          )
                          setContextMenuOpen(false)
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-foreground hover:bg-secondary"
                      >
                        <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Copy as Markdown</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRawMarkdownOpen(true)
                          setContextMenuOpen(false)
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-foreground hover:bg-secondary"
                      >
                        <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>View raw Markdown</span>
                      </button>
                      <a
                        href="/llms.txt"
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setContextMenuOpen(false)}
                        className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs text-foreground hover:bg-secondary"
                      >
                        <span className="flex items-center gap-2">
                          <Terminal className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Open /llms.txt</span>
                        </span>
                        <ExternalLink className="h-3 w-3 text-muted-foreground" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          copyText(
                            'https://picturaai.sbs/api/docs/openapi',
                            'mcp-url',
                            'Copied MCP / OpenAPI spec URL'
                          )
                          setContextMenuOpen(false)
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-foreground hover:bg-secondary"
                      >
                        <Code2 className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Copy MCP Server URL</span>
                      </button>
                      <a
                        href="/api/docs/openapi"
                        download="pictura-openapi.json"
                        onClick={() => setContextMenuOpen(false)}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-foreground hover:bg-secondary"
                      >
                        <Download className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Download OpenAPI 3.1</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                  {renderMixedTitle(activePage.title)}
                </h1>
                {activePage.badge && (
                  <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {activePage.badge}
                  </span>
                )}
              </div>
              <p className="text-base leading-relaxed text-muted-foreground">
                {activePage.description}
              </p>

              {activePage.method && activePage.endpoint && (
                <div className="inline-flex max-w-full items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2 overflow-x-auto">
                  <span className="shrink-0 rounded-md bg-primary/15 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                    {activePage.method}
                  </span>
                  <code className="font-mono text-xs sm:text-sm text-foreground whitespace-nowrap">
                    https://picturaai.sbs{activePage.endpoint}
                  </code>
                </div>
              )}
            </div>
          )}

          {/* Bespoke Illustrated Pipeline Diagram on Models, Video, and API Introduction */}
          {showPipelineIllustration && (
            <figure className="overflow-hidden rounded-3xl border border-border bg-card">
              <img
                src="/images/docs/docs-pipeline.jpg"
                alt="Pictura unified generation pipeline illustrating prompts routed into image, animated video, and neural voice outputs"
                className="w-full aspect-[16/9] object-cover bg-[#FAF8F5]"
              />
              <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-secondary/30 px-5 py-3 text-xs text-muted-foreground">
                <span>
                  <strong className="font-semibold text-foreground">Unified Routing Pipeline:</strong>{' '}
                  Single REST envelope dispatching across Images, PicturaGen HD Video, and Voice S3 Pro.
                </span>
                <span className="font-mono text-[11px] text-primary">OpenAPI 3.1</span>
              </figcaption>
            </figure>
          )}

          {/* Mobile / Tablet Interactive Playground (above xl it moves to the sticky right column) */}
          {activePage.playground && (
            <div className="xl:hidden">
              <EndpointPlaygroundPanel
                playground={activePage.playground}
                copiedId={copiedId}
                onCopy={copyText}
              />
            </div>
          )}

          {/* Structured Content Sections */}
          <div className="space-y-10">
            {activePage.sections.map((section) => {
              const selectedLang =
                codeLangBySection[section.id] || section.codeExamples?.[0]?.lang || 'curl'
              const activeCode =
                section.codeExamples?.find((c) => c.lang === selectedLang) ||
                section.codeExamples?.[0]

              return (
                <section key={section.id} id={section.id} className="scroll-mt-32 space-y-4">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    {renderMixedTitle(section.heading)}
                  </h2>

                  {section.paragraphs?.map((para, idx) => (
                    <p key={idx} className="text-[15px] leading-relaxed text-muted-foreground">
                      {para}
                    </p>
                  ))}

                  {section.callout && (
                    <div
                      className={`rounded-2xl border p-4 flex items-start gap-3 ${
                        section.callout.kind === 'warning'
                          ? 'border-destructive/30 bg-destructive/5'
                          : 'border-primary/30 bg-primary/5'
                      }`}
                    >
                      {section.callout.kind === 'warning' ? (
                        <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                      ) : (
                        <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1 text-xs sm:text-sm">
                        <p className="font-semibold text-foreground">{section.callout.title}</p>
                        <p className="text-muted-foreground leading-relaxed">
                          {section.callout.body}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Illustrated CardGroup Grid — spacious 1-col mobile, 2-col desktop, zero squeeze */}
                  {section.cards && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                      {section.cards.map((card) => {
                        const Icon = CARD_ICONS[card.icon]
                        const inner = (
                          <div className="group h-full overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/60 flex flex-col">
                            <CardVisualHeader card={card} />
                            <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/12 text-primary shrink-0">
                                    <Icon className="h-3.5 w-3.5" />
                                  </span>
                                  <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                                    {card.title}
                                  </h3>
                                </div>
                                <p className="text-xs sm:text-[13.5px] leading-relaxed text-muted-foreground">
                                  {card.description}
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                                <span>Explore guide</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </span>
                            </div>
                          </div>
                        )

                        if (card.targetSlug) {
                          return (
                            <button
                              key={card.title}
                              type="button"
                              onClick={() => selectPageBySlug(card.targetSlug!)}
                              className="text-left h-full"
                            >
                              {inner}
                            </button>
                          )
                        }
                        return (
                          <a
                            key={card.title}
                            href={card.href || '#'}
                            target="_blank"
                            rel="noreferrer"
                            className="block h-full"
                          >
                            {inner}
                          </a>
                        )
                      })}
                    </div>
                  )}

                  {/* Vertical Numbered Steps */}
                  {section.steps && (
                    <ol className="space-y-6 border-l border-border pl-6 ml-3">
                      {section.steps.map((step, idx) => (
                        <li key={step.title} className="relative space-y-2.5">
                          <span className="absolute -left-[37px] top-0 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card font-mono text-xs font-semibold text-primary">
                            {idx + 1}
                          </span>
                          <h3 className="text-sm sm:text-base font-semibold text-foreground">
                            {step.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            {step.description}
                          </p>
                          {step.code && (
                            <div className="overflow-hidden rounded-xl border border-[#2D2520] bg-[#161311]">
                              <div className="flex items-center justify-between border-b border-[#2D2520] px-3 py-1.5">
                                <span className="font-mono text-[11px] text-[#A89B8F]">
                                  {step.lang || 'code'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => copyText(step.code!, `step-${section.id}-${idx}`)}
                                  className="text-[11px] text-[#C7B8A8] hover:text-white"
                                >
                                  {copiedId === `step-${section.id}-${idx}` ? 'Copied' : 'Copy'}
                                </button>
                              </div>
                              <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[#E8DDD1]">
                                <code>{step.code}</code>
                              </pre>
                            </div>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}

                  {section.bullets && (
                    <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                      {section.bullets.map((b, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Parameter Field Spec List */}
                  {section.params && (
                    <div className="divide-y divide-border rounded-2xl border border-border bg-card">
                      {section.params.map((param) => (
                        <div key={param.name} className="p-4 space-y-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <code className="font-mono font-semibold text-primary">
                              {param.name}
                            </code>
                            <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                              {param.type}
                            </span>
                            {param.required && (
                              <span className="rounded bg-destructive/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-destructive">
                                required
                              </span>
                            )}
                            {param.defaultVal && (
                              <span className="text-muted-foreground">
                                default <code className="font-mono text-foreground">{param.defaultVal}</code>
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {param.description}
                          </p>
                          {param.enumValues && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <span className="text-[11px] text-muted-foreground">Allowed:</span>
                              {param.enumValues.map((val) => (
                                <code
                                  key={val}
                                  className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground"
                                >
                                  {val}
                                </code>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Structured Data Tables */}
                  {section.table && (
                    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                      <table className="w-full min-w-[520px] text-left text-xs sm:text-sm">
                        <thead className="border-b border-border bg-secondary/45">
                          <tr>
                            {section.table.headers.map((header) => (
                              <th key={header} className="px-4 py-3 font-semibold text-foreground">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {section.table.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-4 py-3 ${
                                    cIdx === 0
                                      ? 'font-mono text-xs font-semibold text-primary whitespace-nowrap'
                                      : 'text-muted-foreground'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Interactive Code Switcher */}
                  {section.codeExamples && activeCode && (
                    <div className="overflow-hidden rounded-2xl border border-[#2D2520] bg-[#161311]">
                      <div className="flex items-center justify-between gap-2 border-b border-[#2D2520] px-3 py-2">
                        <div className="flex items-center gap-1 overflow-x-auto">
                          {section.codeExamples.map((ex) => (
                            <button
                              key={ex.lang}
                              type="button"
                              onClick={() =>
                                setCodeLangBySection((prevMap) => ({
                                  ...prevMap,
                                  [section.id]: ex.lang,
                                }))
                              }
                              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                                activeCode.lang === ex.lang
                                  ? 'bg-[#2D2520] text-[#FAF8F5]'
                                  : 'text-[#A89B8F] hover:text-[#FAF8F5]'
                              }`}
                            >
                              {ex.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(activeCode.code, `code-${section.id}`)}
                          className="inline-flex items-center gap-1 text-xs text-[#C7B8A8] hover:text-white shrink-0"
                        >
                          {copiedId === `code-${section.id}` ? (
                            <Check className="h-3.5 w-3.5 text-[#D8915C]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedId === `code-${section.id}` ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#E8DDD1]">
                        <code>{activeCode.code}</code>
                      </pre>
                    </div>
                  )}

                  {/* Expandable Accordions */}
                  {section.accordions && (
                    <div className="divide-y divide-border rounded-2xl border border-border bg-card overflow-hidden">
                      {section.accordions.map((item, idx) => {
                        const accKey = `${section.id}-${idx}`
                        const isOpen = Boolean(openAccordions[accKey])
                        return (
                          <div key={item.title}>
                            <button
                              type="button"
                              onClick={() => toggleAccordion(accKey)}
                              aria-expanded={isOpen}
                              className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-secondary/40 transition-colors"
                            >
                              <span className="text-sm font-semibold text-foreground">
                                {item.title}
                              </span>
                              <ChevronDown
                                className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${
                                  isOpen ? 'rotate-180 text-primary' : ''
                                }`}
                              />
                            </button>
                            {isOpen && (
                              <div className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                                {item.body}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Release Changelog Entries */}
                  {section.changelogEntries && (
                    <div className="space-y-6">
                      {section.changelogEntries.map((entry) => (
                        <article
                          key={entry.version}
                          className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-3.5"
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="rounded-full bg-primary/15 px-3 py-0.5 font-mono text-xs font-semibold text-primary">
                              {entry.version}
                            </span>
                            <span className="rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                              {entry.tag}
                            </span>
                            <span className="text-xs text-muted-foreground">{entry.date}</span>
                          </div>
                          <h3 className="text-lg font-semibold text-foreground">
                            {entry.headline}
                          </h3>
                          <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                            {entry.highlights.map((h) => (
                              <li key={h} className="leading-relaxed">
                                {h}
                              </li>
                            ))}
                          </ul>
                        </article>
                      ))}
                    </div>
                  )}

                  {section.responseJson && (
                    <div className="overflow-hidden rounded-2xl border border-[#2D2520] bg-[#161311]">
                      <div className="border-b border-[#2D2520] px-4 py-2 text-xs font-mono text-[#B5CDA3]">
                        Response JSON
                      </div>
                      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#B5CDA3]">
                        <code>{section.responseJson}</code>
                      </pre>
                    </div>
                  )}
                </section>
              )
            })}
          </div>

          {/* "Was this page helpful?" Feedback Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4">
            <p className="text-xs sm:text-sm font-medium text-foreground">
              {feedbackBySlug[activePage.slug]
                ? 'Thanks for your feedback — we use it to improve Pictura Docs.'
                : 'Was this page helpful?'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFeedbackBySlug((prev) => ({ ...prev, [activePage.slug]: 'yes' }))
                  toast.success('Thanks for the positive feedback!')
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  feedbackBySlug[activePage.slug] === 'yes'
                    ? 'border-primary bg-primary/12 text-primary'
                    : 'border-border bg-background text-foreground hover:bg-secondary'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>Yes</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedbackBySlug((prev) => ({ ...prev, [activePage.slug]: 'no' }))
                  toast.success('Feedback recorded.')
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  feedbackBySlug[activePage.slug] === 'no'
                    ? 'border-primary bg-primary/12 text-primary'
                    : 'border-border bg-background text-foreground hover:bg-secondary'
                }`}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                <span>No</span>
              </button>
            </div>
          </div>

          {/* Prev / Next Pagination */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-border pt-6">
            {prev ? (
              <button
                type="button"
                onClick={() => selectPage(prev)}
                className="rounded-2xl border border-border bg-card p-4 text-left hover:border-primary transition-colors"
              >
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </span>
                <p className="mt-1 text-sm font-semibold text-foreground">{prev.title}</p>
              </button>
            ) : (
              <div />
            )}

            {next && (
              <button
                type="button"
                onClick={() => selectPage(next)}
                className="rounded-2xl border border-border bg-card p-4 text-right hover:border-primary transition-colors"
              >
                <span className="inline-flex items-center justify-end gap-1 text-xs text-muted-foreground">
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
                <p className="mt-1 text-sm font-semibold text-foreground">{next.title}</p>
              </button>
            )}
          </div>
        </main>

        {/* Right Sticky Column: Interactive API Playground (for Endpoints) OR "On This Page" TOC */}
        {hasPlayground && activePage.playground ? (
          <aside className="hidden xl:block border-l border-border px-5 py-8 sticky top-[104px] h-[calc(100vh-104px)] overflow-y-auto">
            <EndpointPlaygroundPanel
              playground={activePage.playground}
              copiedId={copiedId}
              onCopy={copyText}
            />
          </aside>
        ) : (
          <aside className="hidden xl:block px-5 py-10 sticky top-[104px] h-[calc(100vh-104px)] overflow-y-auto">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-foreground">On this page</p>
              <nav aria-label="On this page" className="flex flex-col gap-2 border-l border-border pl-3">
                {activePage.sections.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {sec.heading}
                  </a>
                ))}
              </nav>

              <div className="border-t border-border pt-4 space-y-2 text-xs">
                <Link
                  href="/api-docs"
                  prefetch={false}
                  className="block text-muted-foreground hover:text-foreground"
                >
                  Classic API Overview →
                </Link>
                <Link
                  href="/voice"
                  prefetch={false}
                  className="block text-muted-foreground hover:text-foreground"
                >
                  Pictura Voice Studio →
                </Link>
                <a
                  href="/llms.txt"
                  target="_blank"
                  rel="noreferrer"
                  className="block text-muted-foreground hover:text-foreground"
                >
                  /llms.txt Index →
                </a>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
