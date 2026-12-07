'use client'

import { useMemo, useRef, useState } from 'react'
import {
  AlignCenter,
  AlignLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  LayoutGrid,
  Palette,
  RotateCcw,
  Search,
  Type,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  CELEBRATION_CATEGORIES,
  CELEBRATION_FORMATS,
  CELEBRATION_PALETTES,
  CELEBRATION_TEMPLATES,
  createDesignFromTemplate,
  type CelebrationCategory,
  type CelebrationDesignState,
  type CelebrationFontPair,
  type CelebrationFrameStyle,
  type CelebrationMotif,
} from '@/lib/celebration-templates'
import {
  CelebrationCanvas,
  downloadCelebrationPng,
  downloadCelebrationSvg,
} from './celebration-canvas'

const FRAME_OPTIONS: Array<{ id: CelebrationFrameStyle; label: string }> = [
  { id: 'arch', label: 'Arch' },
  { id: 'double-border', label: 'Double Frame' },
  { id: 'stamp', label: 'Postcard' },
  { id: 'bauhaus', label: 'Bauhaus' },
  { id: 'crest', label: 'Heirloom' },
  { id: 'adire-geometric', label: 'Geometric' },
  { id: 'minimal-editorial', label: 'Editorial' },
]

const MOTIF_OPTIONS: Array<{ id: CelebrationMotif; label: string }> = [
  { id: 'evergreen-pine', label: 'Pine Tree' },
  { id: 'botanical-wreath', label: 'Wreath' },
  { id: 'crescent-lantern', label: 'Lantern & Crescent' },
  { id: 'sunburst-compass', label: 'Compass Rays' },
  { id: 'wax-seal', label: 'Heart Seal' },
  { id: 'laurel-crest', label: 'Laurel Crest' },
  { id: 'monogram-ring', label: 'Monogram Ring' },
  { id: 'diamond-shield', label: 'Diamond Mark' },
  { id: 'wheat-sheaf', label: 'Harvest Wheat' },
  { id: 'geometric-confetti', label: 'Festive Ribbon' },
]

const FONT_OPTIONS: Array<{ id: CelebrationFontPair; label: string; sample: string }> = [
  { id: 'editorial', label: 'Editorial', sample: 'Serif + Sans' },
  { id: 'modern', label: 'Modern', sample: 'Clean Sans' },
  { id: 'classic', label: 'Classic', sample: 'All Serif' },
]

export function CelebrationStudio({ initialTemplateId }: { initialTemplateId?: string }) {
  const [activeCategory, setActiveCategory] = useState<CelebrationCategory>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [editorTab, setEditorTab] = useState<'text' | 'style'>('text')
  const [exportingPng, setExportingPng] = useState(false)
  const [copiedText, setCopiedText] = useState(false)
  const [showAllTemplates, setShowAllTemplates] = useState(false)
  const railRef = useRef<HTMLDivElement | null>(null)

  const scrollTemplateRail = (dir: 'left' | 'right') => {
    if (!railRef.current) return
    railRef.current.scrollBy({
      left: dir === 'left' ? -460 : 460,
      behavior: 'smooth',
    })
  }

  const [design, setDesign] = useState<CelebrationDesignState>(() =>
    createDesignFromTemplate(initialTemplateId || CELEBRATION_TEMPLATES[0].id)
  )

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return CELEBRATION_TEMPLATES.filter((tpl) => {
      const matchesCat = activeCategory === 'all' || tpl.category === activeCategory
      if (!matchesCat) return false
      if (!q) return true
      return (
        tpl.title.toLowerCase().includes(q) ||
        tpl.subtitle.toLowerCase().includes(q) ||
        tpl.defaults.headline.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q)
      )
    })
  }, [activeCategory, searchQuery])

  const updateField = <K extends keyof CelebrationDesignState>(
    key: K,
    value: CelebrationDesignState[K]
  ) => {
    setDesign((prev) => ({ ...prev, [key]: value }))
  }

  const handleSelectTemplate = (templateId: string) => {
    setDesign(createDesignFromTemplate(templateId))
  }

  const handleReset = () => {
    setDesign(createDesignFromTemplate(design.templateId))
    toast.success('Template restored to defaults')
  }

  const handleDownloadPng = async () => {
    setExportingPng(true)
    try {
      await downloadCelebrationPng(design, 2)
      toast.success('High-resolution PNG downloaded')
    } catch {
      toast.error('Could not export PNG. Try downloading SVG instead.')
    } finally {
      setExportingPng(false)
    }
  }

  const handleDownloadSvg = () => {
    downloadCelebrationSvg(design)
    toast.success('Vector SVG downloaded')
  }

  const handleCopyMessage = async () => {
    const text = [design.headline, design.recipient, design.message, design.eventDetails, design.sender]
      .filter(Boolean)
      .join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopiedText(true)
      toast.success('Celebration note copied')
      setTimeout(() => setCopiedText(false), 1800)
    } catch {
      toast.error('Unable to copy text')
    }
  }

  const isLogoMode = design.format === 'logo'

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-24 pb-20">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-border pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Seasonal Celebration &amp; Logo Studio
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Create flyers, heartfelt cards &amp; custom logos
          </h1>
          <p className="mt-2 text-sm sm:text-base text-muted-foreground leading-relaxed">
            Pick a seasonal template for loved ones, festive gatherings, or your brand mark. Type directly to edit every line, switch styles in one click, and download print-ready PNG or SVG.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Reset
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
          >
            <FileCode2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            Download SVG
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exportingPng}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            {exportingPng ? 'Exporting...' : 'Download PNG'}
          </button>
        </div>
      </div>

      {/* Category Filter + Search */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {CELEBRATION_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`shrink-0 h-8 rounded-lg px-3 text-xs font-medium border transition-colors ${
                  active
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary'
                }`}
              >
                {cat.label}
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Christmas, Eid, Logo..."
            aria-label="Search seasonal templates"
            className="h-9 w-full rounded-lg border border-border bg-card pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Template Gallery Strip */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
            {filteredTemplates.length} templates ready to customize
          </span>

          <div className="flex items-center gap-1.5">
            {!showAllTemplates && filteredTemplates.length > 4 && (
              <>
                <button
                  type="button"
                  onClick={() => scrollTemplateRail('left')}
                  aria-label="Scroll templates left"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollTemplateRail('right')}
                  aria-label="Scroll templates right"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowAllTemplates((prev) => !prev)}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
            >
              {showAllTemplates ? 'Compact strip' : `View all (${filteredTemplates.length})`}
            </button>
          </div>
        </div>

        {filteredTemplates.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            No templates matched &ldquo;{searchQuery}&rdquo;. Try another occasion or view All Styles.
          </div>
        ) : (
          <div
            ref={railRef}
            className={
              showAllTemplates
                ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3'
                : 'flex gap-3 overflow-x-auto pb-1.5 no-scrollbar snap-x snap-mandatory'
            }
          >
            {filteredTemplates.map((tpl) => {
              const selected = design.templateId === tpl.id
              const previewState = createDesignFromTemplate(tpl.id)
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl.id)}
                  className={`group text-left rounded-xl border p-2 transition-colors ${
                    showAllTemplates ? '' : 'w-44 shrink-0 snap-start'
                  } ${
                    selected
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-card hover:border-foreground/30 hover:bg-secondary/40'
                  }`}
                >
                  <div className="flex items-center justify-center rounded-lg bg-secondary/50 p-2 h-28 overflow-hidden">
                    <CelebrationCanvas
                      design={previewState}
                      className="max-h-full max-w-full h-full w-auto border-0 rounded-md"
                      alt={tpl.title}
                    />
                  </div>
                  <div className="mt-2 px-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-foreground truncate">{tpl.title}</p>
                      {selected && (
                        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">{tpl.subtitle}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Main Split Editor: Live Canvas + Controls */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Preview Column */}
        <div className="lg:col-span-7 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            {/* Format Switcher Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-border">
              <div className="flex flex-wrap items-center gap-1.5">
                {CELEBRATION_FORMATS.map((fmt) => {
                  const active = design.format === fmt.id
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => updateField('format', fmt.id)}
                      className={`h-8 rounded-lg px-3 text-xs font-medium border transition-colors ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {fmt.label}{' '}
                      <span className={active ? 'opacity-80' : 'text-muted-foreground/80'}>
                        {fmt.ratioLabel}
                      </span>
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                {copiedText ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Copy Note
                  </>
                )}
              </button>
            </div>

            {/* Canvas Stage */}
            <div className="flex items-center justify-center rounded-xl border border-border bg-secondary/40 p-4 sm:p-8 min-h-[380px] sm:min-h-[540px]">
              <CelebrationCanvas
                design={design}
                className={
                  design.format === 'story'
                    ? 'w-full max-w-[320px]'
                    : design.format === 'flyer'
                      ? 'w-full max-w-[430px]'
                      : 'w-full max-w-[460px]'
                }
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Live vector preview • Updates instantly as you type</span>
              <span>Zero watermark • Crisp PNG &amp; SVG export</span>
            </div>
          </div>
        </div>

        {/* Editor Controls Column */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            {/* Editor Tabs */}
            <div className="grid grid-cols-2 border-b border-border bg-secondary/40 p-1.5 gap-1.5">
              <button
                type="button"
                onClick={() => setEditorTab('text')}
                className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  editorTab === 'text'
                    ? 'bg-card text-foreground border border-border'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Type className="h-3.5 w-3.5" strokeWidth={1.75} />
                Type &amp; Edit Text
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('style')}
                className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  editorTab === 'style'
                    ? 'bg-card text-foreground border border-border'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Palette className="h-3.5 w-3.5" strokeWidth={1.75} />
                Colors, Style &amp; Emblem
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {editorTab === 'text' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="cel-kicker" className="block text-xs font-medium text-foreground mb-1">
                        {isLogoMode ? 'Established / Top Label' : 'Occasion Kicker'}
                      </label>
                      <input
                        id="cel-kicker"
                        type="text"
                        value={design.kicker}
                        onChange={(e) => updateField('kicker', e.target.value)}
                        placeholder="SEASON OF JOY"
                        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="cel-monogram" className="block text-xs font-medium text-foreground mb-1">
                        {isLogoMode ? 'Logo Monogram (1–3 chars)' : 'Emblem Initials'}
                      </label>
                      <input
                        id="cel-monogram"
                        type="text"
                        maxLength={3}
                        value={design.monogram}
                        onChange={(e) => updateField('monogram', e.target.value.toUpperCase())}
                        placeholder="AF"
                        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm font-semibold uppercase tracking-widest text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="cel-headline" className="block text-xs font-medium text-foreground mb-1">
                      {isLogoMode ? 'Brand / Celebration Name' : 'Main Headline'}
                    </label>
                    <input
                      id="cel-headline"
                      type="text"
                      value={design.headline}
                      onChange={(e) => updateField('headline', e.target.value)}
                      placeholder="Merry Christmas"
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="cel-recipient" className="block text-xs font-medium text-foreground mb-1">
                      {isLogoMode ? 'Tagline / Subtitle' : 'For / Loved One Name'}
                    </label>
                    <input
                      id="cel-recipient"
                      type="text"
                      value={design.recipient}
                      onChange={(e) => updateField('recipient', e.target.value)}
                      placeholder="Dearest Amara"
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  {!isLogoMode && (
                    <div>
                      <label htmlFor="cel-message" className="block text-xs font-medium text-foreground mb-1">
                        Heartfelt Message / Invitation Note
                      </label>
                      <textarea
                        id="cel-message"
                        rows={3}
                        value={design.message}
                        onChange={(e) => updateField('message', e.target.value)}
                        placeholder="Write your warm wishes or event message..."
                        className="w-full rounded-lg border border-border bg-background p-3 text-sm text-foreground leading-relaxed focus:border-primary focus:outline-none resize-none"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="cel-details" className="block text-xs font-medium text-foreground mb-1">
                      {isLogoMode ? 'Location / Year Line' : 'Date, Time, Venue or Footer Strip'}
                    </label>
                    <input
                      id="cel-details"
                      type="text"
                      value={design.eventDetails}
                      onChange={(e) => updateField('eventDetails', e.target.value)}
                      placeholder="DEC 25 • LAGOS"
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  {!isLogoMode && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="cel-sender" className="block text-xs font-medium text-foreground mb-1">
                          From / Hosted By
                        </label>
                        <input
                          id="cel-sender"
                          type="text"
                          value={design.sender}
                          onChange={(e) => updateField('sender', e.target.value)}
                          placeholder="With Love, Daniel"
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="cel-badge" className="block text-xs font-medium text-foreground mb-1">
                          Top Tag Text
                        </label>
                        <input
                          id="cel-badge"
                          type="text"
                          value={design.badgeText}
                          onChange={(e) => updateField('badgeText', e.target.value)}
                          placeholder="NOEL 2026"
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Color Palette Picker */}
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-2">Flat Color Palette</p>
                    <div className="grid grid-cols-2 gap-2">
                      {CELEBRATION_PALETTES.map((pal) => {
                        const active = design.paletteId === pal.id
                        return (
                          <button
                            key={pal.id}
                            type="button"
                            onClick={() => updateField('paletteId', pal.id)}
                            className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                              active
                                ? 'border-primary bg-primary/5'
                                : 'border-border bg-background hover:bg-secondary/60'
                            }`}
                          >
                            <span className="flex items-center -space-x-1 shrink-0">
                              <span
                                className="h-4 w-4 rounded-full border border-black/15"
                                style={{ backgroundColor: pal.bg }}
                              />
                              <span
                                className="h-4 w-4 rounded-full border border-black/15"
                                style={{ backgroundColor: pal.accent }}
                              />
                              <span
                                className="h-4 w-4 rounded-full border border-black/15"
                                style={{ backgroundColor: pal.ink }}
                              />
                            </span>
                            <span className="text-xs font-medium text-foreground truncate">
                              {pal.name}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Frame Style */}
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-2">Border &amp; Frame Style</p>
                    <div className="flex flex-wrap gap-1.5">
                      {FRAME_OPTIONS.map((frame) => {
                        const active = design.frameStyle === frame.id
                        return (
                          <button
                            key={frame.id}
                            type="button"
                            onClick={() => updateField('frameStyle', frame.id)}
                            className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-foreground bg-foreground text-background'
                                : 'border-border bg-background text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {frame.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Motif / Logo Emblem */}
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-2">
                      {isLogoMode ? 'Logo Emblem Mark' : 'Decorative Motif'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {MOTIF_OPTIONS.map((item) => {
                        const active = design.motif === item.id
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => updateField('motif', item.id)}
                            className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {item.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Typography */}
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-2">Typography Pairing</p>
                    <div className="grid grid-cols-3 gap-2">
                      {FONT_OPTIONS.map((f) => {
                        const active = design.fontPair === f.id
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => updateField('fontPair', f.id)}
                            className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                              active
                                ? 'border-primary bg-primary/5'
                                : 'border-border bg-background hover:bg-secondary/60'
                            }`}
                          >
                            <div className="text-xs font-semibold text-foreground">{f.label}</div>
                            <div className="text-[11px] text-muted-foreground">{f.sample}</div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Layout Toggles */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                    {!isLogoMode && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateField('alignment', 'center')}
                          className={`h-8 rounded-lg border px-2.5 text-xs font-medium inline-flex items-center gap-1 ${
                            design.alignment === 'center'
                              ? 'border-foreground bg-foreground text-background'
                              : 'border-border bg-background text-muted-foreground'
                          }`}
                        >
                          <AlignCenter className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Center
                        </button>
                        <button
                          type="button"
                          onClick={() => updateField('alignment', 'left')}
                          className={`h-8 rounded-lg border px-2.5 text-xs font-medium inline-flex items-center gap-1 ${
                            design.alignment === 'left'
                              ? 'border-foreground bg-foreground text-background'
                              : 'border-border bg-background text-muted-foreground'
                          }`}
                        >
                          <AlignLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Left
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-3 text-xs">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer text-foreground">
                        <input
                          type="checkbox"
                          checked={design.showOrnament}
                          onChange={(e) => updateField('showOrnament', e.target.checked)}
                          className="accent-primary h-3.5 w-3.5"
                        />
                        Show Emblem
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer text-foreground">
                        <input
                          type="checkbox"
                          checked={design.showBorder}
                          onChange={(e) => updateField('showBorder', e.target.checked)}
                          className="accent-primary h-3.5 w-3.5"
                        />
                        Show Frame
                      </label>
                    </div>
                  </div>
                </>
              )}

              {/* Quick Export Footer inside Editor */}
              <div className="pt-4 border-t border-border flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={exportingPng}
                  className="flex-1 h-10 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} />
                  {exportingPng ? 'Exporting PNG...' : 'Save High-Res PNG'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="h-10 rounded-lg border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-secondary transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <FileCode2 className="h-4 w-4" strokeWidth={1.75} />
                  SVG
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
