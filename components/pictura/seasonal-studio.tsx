'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  Palette,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Type,
  Upload,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  CANVAS_FORMATS,
  COLOR_PALETTES,
  FONT_STYLES,
  MESSAGE_PRESETS,
  MOTIF_OPTIONS,
  SEASONAL_TEMPLATES,
  TEMPLATE_CATEGORIES,
  buildDesignStateFromTemplate,
  filterTemplates,
  getExportFilename,
  getTemplateById,
  type CanvasFormatId,
  type DesignFields,
  type DesignState,
  type FontStyleId,
  type MotifId,
  type SeasonalTemplate,
  type TemplateCategory,
} from '@/lib/seasonal-templates'
import { SeasonalArtworkSvg, type EditableFieldKey } from './seasonal-artwork-svg'

type EditorTab = 'text' | 'style' | 'media'

const FORMAT_LIST: CanvasFormatId[] = ['flyer', 'square', 'story', 'banner']
const FONT_LIST: FontStyleId[] = ['editorial', 'modern', 'classic', 'poster']

export function SeasonalStudio({ initialTemplateId }: { initialTemplateId?: string }) {
  const initialTemplate = useMemo(() => getTemplateById(initialTemplateId), [initialTemplateId])

  const [category, setCategory] = useState<TemplateCategory>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [editorTab, setEditorTab] = useState<EditorTab>('text')
  const [design, setDesign] = useState<DesignState>(() => buildDesignStateFromTemplate(initialTemplate))
  const [activeField, setActiveField] = useState<EditableFieldKey | null>(null)
  const [exporting, setExporting] = useState<'png' | 'svg' | null>(null)
  const [copiedCaption, setCopiedCaption] = useState(false)

  const svgRef = useRef<SVGSVGElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const fieldRefs = useRef<Partial<Record<EditableFieldKey, HTMLInputElement | HTMLTextAreaElement | null>>>({})

  const activeTemplate = useMemo(() => getTemplateById(design.templateId), [design.templateId])
  const filteredTemplates = useMemo(
    () => filterTemplates(SEASONAL_TEMPLATES, category, searchQuery),
    [category, searchQuery]
  )

  // Sync if URL query param changes
  useEffect(() => {
    if (!initialTemplateId) return
    const next = getTemplateById(initialTemplateId)
    setDesign(buildDesignStateFromTemplate(next))
  }, [initialTemplateId])

  const selectTemplate = useCallback((template: SeasonalTemplate) => {
    setDesign((prev) => ({
      ...buildDesignStateFromTemplate(template),
      photoDataUrl: prev.photoDataUrl,
    }))
    setActiveField(null)
  }, [])

  const updateField = useCallback((key: EditableFieldKey, value: string) => {
    setDesign((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        [key]: value,
      },
    }))
  }, [])

  const handleSelectCanvasField = useCallback((field: EditableFieldKey) => {
    setEditorTab('text')
    setActiveField(field)
    window.setTimeout(() => {
      const el = fieldRefs.current[field]
      if (el) {
        el.focus()
        el.select?.()
      }
    }, 30)
  }, [])

  const handleReset = useCallback(() => {
    setDesign(buildDesignStateFromTemplate(activeTemplate))
    setActiveField(null)
    toast.success('Reset to template defaults')
  }, [activeTemplate])

  const handlePhotoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a PNG, JPG, or WebP image')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Please pick an image smaller than 8 MB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDesign((prev) => ({ ...prev, photoDataUrl: reader.result as string }))
        toast.success('Photo added to your design')
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }, [])

  const handleDownloadSvg = useCallback(() => {
    if (!svgRef.current) return
    setExporting('svg')
    try {
      const clone = svgRef.current.cloneNode(true) as SVGSVGElement
      const format = CANVAS_FORMATS[design.format]
      clone.setAttribute('width', String(format.width))
      clone.setAttribute('height', String(format.height))
      const serializer = new XMLSerializer()
      const svgString = `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = getExportFilename(design.fields.headline, design.format, 'svg')
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success('Vector SVG downloaded')
    } catch {
      toast.error('Could not export SVG. Please try again.')
    } finally {
      setExporting(null)
    }
  }, [design.fields.headline, design.format])

  const handleDownloadPng = useCallback(async () => {
    if (!svgRef.current) return
    setExporting('png')
    try {
      const format = CANVAS_FORMATS[design.format]
      const scale = 2
      const clone = svgRef.current.cloneNode(true) as SVGSVGElement
      clone.setAttribute('width', String(format.width * scale))
      clone.setAttribute('height', String(format.height * scale))

      const serializer = new XMLSerializer()
      const svgString = serializer.serializeToString(clone)
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
      const blobUrl = URL.createObjectURL(svgBlob)

      await new Promise<void>((resolve, reject) => {
        const img = new window.Image()
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas')
            canvas.width = format.width * scale
            canvas.height = format.height * scale
            const ctx = canvas.getContext('2d')
            if (!ctx) {
              reject(new Error('Canvas unavailable'))
              return
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
            URL.revokeObjectURL(blobUrl)
            canvas.toBlob((pngBlob) => {
              if (!pngBlob) {
                reject(new Error('PNG export failed'))
                return
              }
              const pngUrl = URL.createObjectURL(pngBlob)
              const a = document.createElement('a')
              a.href = pngUrl
              a.download = getExportFilename(design.fields.headline, design.format, 'png')
              document.body.appendChild(a)
              a.click()
              a.remove()
              URL.revokeObjectURL(pngUrl)
              resolve()
            }, 'image/png')
          } catch (err) {
            URL.revokeObjectURL(blobUrl)
            reject(err)
          }
        }
        img.onerror = () => {
          URL.revokeObjectURL(blobUrl)
          reject(new Error('SVG rasterization failed'))
        }
        img.src = blobUrl
      })

      toast.success('High-resolution PNG downloaded')
    } catch {
      toast.error('Could not export PNG. Try downloading SVG instead.')
    } finally {
      setExporting(null)
    }
  }, [design.fields.headline, design.format])

  const handleCopyCaption = useCallback(async () => {
    const parts = [
      design.fields.headline,
      design.fields.recipient,
      design.fields.message,
      design.fields.details,
      design.fields.signature,
    ].filter((s) => s.trim().length > 0)
    try {
      await navigator.clipboard.writeText(parts.join('\n'))
      setCopiedCaption(true)
      toast.success('Greeting text copied to clipboard')
      window.setTimeout(() => setCopiedCaption(false), 2000)
    } catch {
      toast.error('Could not access clipboard')
    }
  }, [design.fields])

  const activeFormat = CANVAS_FORMATS[design.format]
  const isLogoMode = activeTemplate.kind === 'logo'

  return (
    <div className="min-h-screen bg-background pt-20 pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Top Header Row */}
        <div className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Link href="/" className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
                <ArrowLeft className="h-3.5 w-3.5" />
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-primary font-semibold">Seasonal Flyer, Card &amp; Logo Studio</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl text-balance">
              Create festive flyers, loved-one cards &amp; logos
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Pick a style, tap any text to edit live, swap colors or upload a photo, and export crisp HD PNG or scalable SVG in one click.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleCopyCaption}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary whitespace-nowrap shrink-0"
            >
              {copiedCaption ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCaption ? 'Copied' : 'Copy text'}
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              disabled={exporting !== null}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting === 'svg' ? 'Saving...' : 'Download SVG'}
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={exporting !== null}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting === 'png' ? 'Rendering...' : 'Download HD PNG'}
            </button>
          </div>
        </div>

        {/* Category Filter & Search Bar */}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div
            role="tablist"
            aria-label="Seasonal template categories"
            className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0"
          >
            {TEMPLATE_CATEGORIES.map((cat) => {
              const active = category === cat.id
              const count =
                cat.id === 'all'
                  ? SEASONAL_TEMPLATES.length
                  : SEASONAL_TEMPLATES.filter((t) => t.category === cat.id).length
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:border-primary/40'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-primary-foreground/80' : 'text-muted-foreground'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor="seasonal-template-search" className="sr-only">
              Search seasonal templates and logos
            </label>
            <input
              id="seasonal-template-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search flyers, cards, logos..."
              className="h-9 w-full rounded-lg border border-border bg-card pl-8 pr-8 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear template search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Main 3-Zone Responsive Workspace */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[272px_minmax(0,1fr)_340px] lg:items-start">
          {/* ZONE 1: Visual Template Gallery (appears after preview on mobile, left rail on desktop) */}
          <aside className="order-2 rounded-2xl border border-border bg-card p-3.5 lg:order-1 lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <LayoutGrid className="h-4 w-4 text-primary" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Styles ({filteredTemplates.length})
                </h2>
              </div>
              <span className="text-[11px] text-muted-foreground">Tap to switch</span>
            </div>

            {filteredTemplates.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-xs font-medium text-muted-foreground">No templates match &ldquo;{searchQuery}&rdquo;</p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all')
                    setSearchQuery('')
                  }}
                  className="mt-3 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary"
                >
                  Show all styles
                </button>
              </div>
            ) : (
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-2 lg:grid lg:max-h-[680px] lg:grid-cols-2 lg:gap-2.5 lg:overflow-y-auto lg:overflow-x-hidden lg:pr-1">
                {filteredTemplates.map((tpl) => {
                  const selected = design.templateId === tpl.id
                  const thumbDesign = buildDesignStateFromTemplate(tpl)
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => selectTemplate(tpl)}
                      aria-pressed={selected}
                      className={`group flex w-32 flex-shrink-0 flex-col overflow-hidden rounded-xl border text-left transition-colors lg:w-auto ${
                        selected
                          ? 'border-primary ring-2 ring-primary bg-primary/5'
                          : 'border-border bg-background hover:border-primary/50'
                      }`}
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden bg-secondary p-1.5">
                        <div className="h-full w-full overflow-hidden rounded-md">
                          <SeasonalArtworkSvg
                            design={{ ...thumbDesign, format: tpl.kind === 'logo' ? 'square' : 'flyer' }}
                            template={tpl}
                            className="h-full w-full object-contain"
                          />
                        </div>
                      </div>
                      <div className="px-2 py-2">
                        <p className="truncate text-[11px] font-semibold text-foreground">{tpl.name}</p>
                        <p className="mt-0.5 text-[10px] capitalize text-muted-foreground">{tpl.kind}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </aside>

          {/* ZONE 2: Live Preview Canvas (appears first on mobile, center stage on desktop) */}
          <section className="order-1 flex flex-col rounded-2xl border border-border bg-card p-4 sm:p-5 lg:order-2">
            {/* Format Switcher Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">{activeTemplate.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  Click any text on the preview to edit directly · {activeFormat.width * 2}×{activeFormat.height * 2}px PNG
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-border bg-secondary/50 p-1">
                {FORMAT_LIST.map((fmtId) => {
                  const fmt = CANVAS_FORMATS[fmtId]
                  const active = design.format === fmtId
                  return (
                    <button
                      key={fmtId}
                      type="button"
                      onClick={() => setDesign((prev) => ({ ...prev, format: fmtId }))}
                      aria-pressed={active}
                      className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active ? 'bg-card text-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {fmt.ratioLabel}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Artwork Stage */}
            <div className="mt-4 flex min-h-[360px] items-center justify-center rounded-xl border border-border bg-secondary/45 p-4 sm:min-h-[520px] sm:p-6">
              <div
                data-testid="seasonal-canvas-frame"
                className="w-full overflow-hidden rounded-lg border border-border bg-background"
                style={{
                  maxWidth:
                    design.format === 'story'
                      ? '340px'
                      : design.format === 'banner'
                        ? '640px'
                        : design.format === 'square'
                          ? '480px'
                          : '440px',
                  aspectRatio: `${activeFormat.width} / ${activeFormat.height}`,
                }}
              >
                <SeasonalArtworkSvg
                  design={design}
                  template={activeTemplate}
                  svgRef={svgRef}
                  interactive
                  activeField={activeField}
                  onSelectField={handleSelectCanvasField}
                />
              </div>
            </div>

            {/* Quick Palette Bar right below canvas */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
              <span className="text-xs font-medium text-muted-foreground">Quick color mood</span>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_PALETTES.map((pal) => {
                  const selected = design.paletteId === pal.id
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => setDesign((prev) => ({ ...prev, paletteId: pal.id }))}
                      aria-label={`Apply ${pal.name} palette`}
                      aria-pressed={selected}
                      title={pal.name}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform ${
                        selected ? 'scale-110 border-foreground ring-2 ring-primary' : 'border-border hover:scale-105'
                      }`}
                      style={{ backgroundColor: pal.bg }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: pal.accent }}
                      />
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          {/* ZONE 3: Effortless Editor Panel */}
          <aside className="order-3 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-20">
            {/* Panel Mode Tabs */}
            <div
              role="tablist"
              aria-label="Design editor sections"
              className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-secondary/50 p-1"
            >
              {(
                [
                  { id: 'text', label: 'Text', Icon: Type },
                  { id: 'style', label: 'Style', Icon: Palette },
                  { id: 'media', label: 'Photo', Icon: ImageIcon },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = editorTab === id
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setEditorTab(id)}
                    className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                      active ? 'bg-card text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                )
              })}
            </div>

            {/* TAB 1: TEXT & MESSAGES */}
            {editorTab === 'text' && (
              <div className="mt-4 space-y-3.5">
                {/* 1-click sweet message presets */}
                {!isLogoMode && (
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                      <Heart className="h-3 w-3 text-primary" />
                      <span>Quick message ideas</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {MESSAGE_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setDesign((prev) => ({
                              ...prev,
                              fields: {
                                ...prev.fields,
                                recipient: preset.recipient,
                                message: preset.message,
                              },
                            }))
                          }}
                          className="rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="field-headline" className="block text-xs font-semibold text-foreground">
                    {isLogoMode ? 'Brand / Family Name' : 'Main Headline'}
                  </label>
                  <input
                    id="field-headline"
                    ref={(el) => {
                      fieldRefs.current.headline = el
                    }}
                    type="text"
                    value={design.fields.headline}
                    onChange={(e) => updateField('headline', e.target.value)}
                    onFocus={() => setActiveField('headline')}
                    className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  <div>
                    <label htmlFor="field-recipient" className="block text-xs font-semibold text-foreground">
                      {isLogoMode ? 'Tagline / Subtitle' : 'To / Recipient or Subtitle'}
                    </label>
                    <input
                      id="field-recipient"
                      ref={(el) => {
                        fieldRefs.current.recipient = el
                      }}
                      type="text"
                      value={design.fields.recipient}
                      onChange={(e) => updateField('recipient', e.target.value)}
                      onFocus={() => setActiveField('recipient')}
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label htmlFor="field-kicker" className="block text-xs font-semibold text-foreground">
                      {isLogoMode ? 'Top Label / Est. Line' : 'Occasion / Top Label'}
                    </label>
                    <input
                      id="field-kicker"
                      ref={(el) => {
                        fieldRefs.current.kicker = el
                      }}
                      type="text"
                      value={design.fields.kicker}
                      onChange={(e) => updateField('kicker', e.target.value)}
                      onFocus={() => setActiveField('kicker')}
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 font-mono text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {!isLogoMode && (
                  <div>
                    <label htmlFor="field-message" className="block text-xs font-semibold text-foreground">
                      Personal Message
                    </label>
                    <textarea
                      id="field-message"
                      ref={(el) => {
                        fieldRefs.current.message = el
                      }}
                      rows={3}
                      value={design.fields.message}
                      onChange={(e) => updateField('message', e.target.value)}
                      onFocus={() => setActiveField('message')}
                      className="mt-1 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-xs leading-relaxed text-foreground outline-none focus:border-primary"
                    />
                  </div>
                )}

                <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2.5">
                  <div>
                    <label htmlFor="field-details" className="block text-xs font-semibold text-foreground">
                      {isLogoMode ? 'Footer / Location' : 'Date / Venue'}
                    </label>
                    <input
                      id="field-details"
                      ref={(el) => {
                        fieldRefs.current.details = el
                      }}
                      type="text"
                      value={design.fields.details}
                      onChange={(e) => updateField('details', e.target.value)}
                      onFocus={() => setActiveField('details')}
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2.5 font-mono text-[11px] text-foreground outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label htmlFor="field-monogram" className="block text-xs font-semibold text-foreground">
                      Monogram / Year
                    </label>
                    <input
                      id="field-monogram"
                      ref={(el) => {
                        fieldRefs.current.monogram = el
                      }}
                      type="text"
                      maxLength={5}
                      value={design.fields.monogram}
                      onChange={(e) => updateField('monogram', e.target.value)}
                      onFocus={() => setActiveField('monogram')}
                      placeholder="A&D"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2.5 font-mono text-xs uppercase text-foreground outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {!isLogoMode && (
                  <div>
                    <label htmlFor="field-signature" className="block text-xs font-semibold text-foreground">
                      From / Signature
                    </label>
                    <input
                      id="field-signature"
                      ref={(el) => {
                        fieldRefs.current.signature = el
                      }}
                      type="text"
                      value={design.fields.signature}
                      onChange={(e) => updateField('signature', e.target.value)}
                      onFocus={() => setActiveField('signature')}
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: STYLE, COLORS, TYPOGRAPHY & MOTIFS */}
            {editorTab === 'style' && (
              <div className="mt-4 space-y-5">
                {/* Color Palettes */}
                <div>
                  <p className="text-xs font-semibold text-foreground">Color Palette</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {COLOR_PALETTES.map((pal) => {
                      const active = design.paletteId === pal.id
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => setDesign((prev) => ({ ...prev, paletteId: pal.id }))}
                          aria-pressed={active}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                            active
                              ? 'border-primary bg-primary/8 text-foreground'
                              : 'border-border bg-background text-foreground hover:border-primary/40'
                          }`}
                        >
                          <span
                            className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border border-border"
                            style={{ backgroundColor: pal.bg }}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: pal.accent }}
                            />
                          </span>
                          <span className="truncate text-[11px] font-medium">{pal.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Typography */}
                <div>
                  <p className="text-xs font-semibold text-foreground">Typography</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {FONT_LIST.map((fontId) => {
                      const font = FONT_STYLES[fontId]
                      const active = design.fontStyle === fontId
                      return (
                        <button
                          key={fontId}
                          type="button"
                          onClick={() => setDesign((prev) => ({ ...prev, fontStyle: fontId }))}
                          aria-pressed={active}
                          className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                            active
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background text-foreground hover:border-primary/40'
                          }`}
                        >
                          <span
                            className="block text-sm font-semibold"
                            style={{ fontFamily: font.displayFamily }}
                          >
                            Aa
                          </span>
                          <span className="mt-0.5 block text-[11px] font-medium">{font.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Vector Motif / Emblem */}
                <div>
                  <p className="text-xs font-semibold text-foreground">Festive Emblem &amp; Motif</p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {MOTIF_OPTIONS.map((m) => {
                      const active = design.motif === m.id
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setDesign((prev) => ({ ...prev, motif: m.id }))}
                          aria-pressed={active}
                          className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background text-foreground hover:border-primary/40'
                          }`}
                        >
                          {m.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Subtle Credit Toggle */}
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
                  <span className="text-xs font-medium text-foreground">Include small Pictura mark</span>
                  <input
                    type="checkbox"
                    checked={design.showCredit}
                    onChange={(e) => setDesign((prev) => ({ ...prev, showCredit: e.target.checked }))}
                    className="h-4 w-4 accent-primary"
                  />
                </label>
              </div>
            )}

            {/* TAB 3: PHOTO / CUSTOM LOGO UPLOAD */}
            {editorTab === 'media' && (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Add a photo of a loved one or your logo icon
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Works best on Keepsake Cards, Wreath Cards, and Logo Crests. Your image stays 100% private inside your browser.
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />

                {design.photoDataUrl ? (
                  <div className="space-y-3">
                    <div className="overflow-hidden rounded-xl border border-border bg-secondary">
                      <img
                        src={design.photoDataUrl}
                        alt="Uploaded custom photo"
                        className="h-40 w-full object-cover"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-xs font-semibold text-foreground hover:border-primary"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Replace photo
                      </button>
                      <button
                        type="button"
                        onClick={() => setDesign((prev) => ({ ...prev, photoDataUrl: null }))}
                        className="flex h-9 items-center justify-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-destructive hover:border-destructive/40"
                      >
                        <X className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center transition-colors hover:border-primary"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Upload className="h-4 w-4" />
                    </div>
                    <p className="text-xs font-semibold text-foreground">Click to upload photo or icon</p>
                    <p className="text-[11px] text-muted-foreground">PNG, JPG, or WebP up to 8 MB</p>
                  </button>
                )}

                <div className="rounded-xl border border-border bg-secondary/40 p-3.5">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                    <p className="text-xs font-semibold text-foreground">Want a photo keepsake layout?</p>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    Switch straight to our Polaroid keepsake card so your photo sits front and center above your personal holiday note.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const keepsake = getTemplateById('love-holiday-keepsake')
                      selectTemplate(keepsake)
                    }}
                    className="mt-2.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    Use Photo Keepsake Card
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
