'use client'

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import {
  Search,
  Copy,
  Check,
  Download,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  ArrowUpRight,
  BookOpen,
  FileCode2,
  Info,
  AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'
import { PicturaLogo } from './pictura-logo'
import {
  MINTLIFY_DOC_PAGES,
  filterMintlifyPages,
  getAdjacentPages,
  serializeDocPageToMarkdown,
  type MintlifyTabId,
  type MintlifyDocPage,
} from '@/lib/mintlify-docs-catalog'

export function MintlifyDocsShell() {
  const [activeSlug, setActiveSlug] = useState<string>('index')
  const [activeTab, setActiveTab] = useState<MintlifyTabId>('guides')
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [codeLangBySection, setCodeLangBySection] = useState<Record<string, string>>({})

  const activePage: MintlifyDocPage =
    MINTLIFY_DOC_PAGES.find((p) => p.slug === activeSlug) || MINTLIFY_DOC_PAGES[0]

  const searchResults = useMemo(
    () => (searchQuery.trim() ? filterMintlifyPages(searchQuery) : []),
    [searchQuery]
  )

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

  const selectPage = (page: MintlifyDocPage) => {
    setActiveSlug(page.slug)
    setActiveTab(page.tab)
    setSearchQuery('')
    setMobileNavOpen(false)
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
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

  const sidebarList = (
    <nav aria-label="Documentation navigation" className="space-y-6 py-5 px-4">
      {groupedSidebar.map(([groupName, pages]) => (
        <div key={groupName} className="space-y-1">
          <p className="px-2.5 text-xs font-semibold text-foreground mb-2">{groupName}</p>
          {pages.map((page) => {
            const isCurrent = page.slug === activePage.slug
            return (
              <button
                key={page.slug}
                type="button"
                onClick={() => selectPage(page)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-colors ${
                  isCurrent
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                }`}
              >
                <span className="truncate">{page.title}</span>
                {page.method && (
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      page.method === 'POST'
                        ? 'bg-primary/15 text-primary'
                        : 'bg-secondary text-foreground'
                    }`}
                  >
                    {page.method}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      ))}

      {/* Mintlify Premium Workspace Notice */}
      <div className="rounded-2xl border border-border bg-secondary/40 p-3.5 space-y-2">
        <p className="text-xs font-semibold text-foreground">Mintlify Premium Ready</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Synced with <code className="font-mono text-foreground">/docs/docs.json</code>, MDX guides, and OpenAPI 3.1.
        </p>
        <a
          href="/api/docs/openapi"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <span>View openapi.json</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Mintlify-style Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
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

            {/* Mintlify Top-Level Tabs */}
            <div
              role="tablist"
              aria-label="Documentation sections"
              className="hidden md:inline-flex items-center gap-1 ml-4 rounded-full border border-border bg-card p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'guides'}
                onClick={() => handleTabSwitch('guides')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'guides'
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Guides
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'api-reference'}
                onClick={() => handleTabSwitch('api-reference')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'api-reference'
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5" />
                API Reference
              </button>
            </div>
          </div>

          {/* Search + Quick Actions */}
          <div className="flex items-center gap-2.5 flex-1 justify-end max-w-md">
            <div className="relative flex-1 max-w-[260px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="search"
                aria-label="Search documentation"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search docs..."
                className="w-full h-9 rounded-full border border-border bg-card pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
              />

              {searchQuery.trim() && (
                <div className="absolute right-0 left-0 mt-2 rounded-2xl border border-border bg-card p-1.5 z-50 max-h-72 overflow-y-auto">
                  {searchResults.length === 0 ? (
                    <p className="px-3 py-2.5 text-xs text-muted-foreground">
                      No matching pages found.
                    </p>
                  ) : (
                    searchResults.map((result) => (
                      <button
                        key={result.slug}
                        type="button"
                        onClick={() => selectPage(result)}
                        className="w-full text-left rounded-xl px-3 py-2 hover:bg-secondary/70 transition-colors"
                      >
                        <p className="text-xs font-medium text-foreground">{result.title}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {result.group} · {result.description}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <Link
              href="/developers/playground"
              prefetch={false}
              className="hidden sm:inline-flex items-center rounded-full border border-border bg-card px-3.5 h-9 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap shrink-0"
            >
              Playground
            </Link>
            <Link
              href="/developers/dashboard"
              prefetch={false}
              className="inline-flex items-center rounded-full bg-primary px-4 h-9 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Dashboard
            </Link>
          </div>
        </div>

        {/* Mobile Tab Switcher Row */}
        <div className="md:hidden border-t border-border px-4 py-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleTabSwitch('guides')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium ${
              activeTab === 'guides'
                ? 'bg-foreground text-background'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Guides
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('api-reference')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium ${
              activeTab === 'api-reference'
                ? 'bg-foreground text-background'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            API Reference
          </button>
        </div>
      </header>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] h-full bg-card border-r border-border overflow-y-auto">
            <div className="h-16 px-4 border-b border-border flex items-center justify-between">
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

      {/* 3-Column Mintlify Shell */}
      <div className="mx-auto max-w-[1440px] w-full flex-1 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_220px]">
        {/* Left Sidebar */}
        <aside className="hidden lg:block border-r border-border sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {sidebarList}
        </aside>

        {/* Center Article Body */}
        <main className="min-w-0 px-5 sm:px-10 py-8 sm:py-10 max-w-3xl w-full mx-auto space-y-10">
          {/* Page Header + Mintlify Contextual Actions */}
          <div className="space-y-4 border-b border-border pb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-primary">
                {activePage.group} · <span className="font-mono text-muted-foreground">{activePage.mdxPath}</span>
              </p>

              {/* Mintlify Premium Contextual Actions */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      serializeDocPageToMarkdown(activePage),
                      `md-${activePage.slug}`,
                      'Copied page as Markdown'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
                >
                  {copiedId === `md-${activePage.slug}` ? (
                    <Check className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                  <span>Copy page</span>
                </button>
                <a
                  href="/api/docs/openapi"
                  download="pictura-openapi.json"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>OpenAPI</span>
                </a>
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
              {activePage.title}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              {activePage.description}
            </p>

            {activePage.method && activePage.endpoint && (
              <div className="inline-flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2">
                <span className="rounded-md bg-primary/15 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                  {activePage.method}
                </span>
                <code className="font-mono text-xs sm:text-sm text-foreground">
                  https://picturaai.sbs{activePage.endpoint}
                </code>
              </div>
            )}
          </div>

          {/* Sections */}
          <div className="space-y-10">
            {activePage.sections.map((section) => {
              const selectedLang =
                codeLangBySection[section.id] || section.codeExamples?.[0]?.lang || 'curl'
              const activeCode =
                section.codeExamples?.find((c) => c.lang === selectedLang) ||
                section.codeExamples?.[0]

              return (
                <section key={section.id} id={section.id} className="scroll-mt-24 space-y-4">
                  <h2 className="text-xl font-semibold tracking-tight text-foreground">
                    {section.heading}
                  </h2>

                  {section.paragraphs?.map((para, idx) => (
                    <p key={idx} className="text-[15px] leading-relaxed text-muted-foreground">
                      {para}
                    </p>
                  ))}

                  {section.bullets && (
                    <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                      {section.bullets.map((b, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}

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

                  {section.params && (
                    <div className="divide-y divide-border rounded-2xl border border-border bg-card">
                      {section.params.map((param) => (
                        <div key={param.name} className="p-4 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <code className="font-mono font-semibold text-primary">
                              {param.name}
                            </code>
                            <span className="font-mono text-muted-foreground">{param.type}</span>
                            {param.required && (
                              <span className="text-foreground font-medium">· required</span>
                            )}
                            {param.defaultVal && (
                              <span className="text-muted-foreground">
                                · default <code className="font-mono">{param.defaultVal}</code>
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {param.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {section.table && (
                    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                      <table className="w-full min-w-[480px] text-left text-xs sm:text-sm">
                        <thead className="border-b border-border bg-secondary/45">
                          <tr>
                            {section.table.headers.map((header) => (
                              <th key={header} className="px-4 py-2.5 font-semibold text-foreground">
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
                                  className={`px-4 py-2.5 ${
                                    cIdx === 0
                                      ? 'font-mono text-xs font-medium text-primary whitespace-nowrap'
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

          {/* Prev / Next Mintlify Pagination */}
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

        {/* Right "On This Page" TOC */}
        <aside className="hidden xl:block px-5 py-10 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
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
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
