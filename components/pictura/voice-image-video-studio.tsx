'use client'

import React, { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { VoiceSheet } from './voice-studio-primitives'
import {
  Plus,
  HelpCircle,
  Trophy,
  UserRound,
  ChevronRight,
  ChevronDown,
  Type,
  History,
  X,
  Image as ImageIcon,
  MoreHorizontal,
  SlidersHorizontal,
  ArrowUp,
  Loader2,
  Download,
  Aperture,
  Check,
  ExternalLink,
} from './voice-studio-icons'
import { ImageStackIcon } from './voice-studio-icons'

/** Reference images a prompt can carry at once. */
const MAX_REFERENCES = 4
import { toast } from 'sonner'
import { VoiceLipSyncStudio } from '@/components/pictura/voice-lip-sync-studio'
import type { StudioGenerationItem } from '@/lib/voice-studio-utils'
import {
  CONSISTENT_AFRICAN_AVATARS,
  type ConsistentAvatar,
} from '@/lib/african-story-samples'

type ExploreTab = 'explore' | 'history'
type ComposerMode = 'image' | 'video' | 'lipsync' | 'agent'

interface ReferenceItem {
  id: string
  label: string
  url: string
  file?: File
}

interface MediaGenerationRecord {
  id: string
  mode: ComposerMode
  prompt: string
  model: string
  aspectRatio: string
  mediaUrl: string
  mediaType: 'image' | 'video'
  createdAt: string
}

const QUICK_CHIPS: Array<{
  label: string
  mode: ComposerMode
  model?: string
  presetPrompt: string
}> = [
  {
    label: 'Image',
    mode: 'image',
    model: 'pi-1.5-turbo',
    presetPrompt: 'Editorial Lagos twilight portrait of @Zainab in terracotta silk and soft golden hour lighting',
  },
  {
    label: 'Video',
    mode: 'video',
    model: 'pi-1.5-turbo',
    presetPrompt: 'Smooth tracking cinema shot of @Image 1 sprinting across a dusk Lagos overpass in golden rain',
  },
  {
    label: 'Lip sync',
    mode: 'lipsync',
    model: 'pi-1.5-turbo',
    presetPrompt: 'Sync @Tunde studio portrait with warm documentary narration and natural studio blinks',
  },
  {
    label: 'Pictura 1.5 Turbo',
    mode: 'image',
    model: 'pi-1.5-turbo',
    presetPrompt: 'Ultra-detailed Afrofuturist editorial visual of @Image 1 with warm terracotta sunlight',
  },
  {
    label: 'Pictura 1.0',
    mode: 'image',
    model: 'pi-1.0',
    presetPrompt: 'Warm editorial photography of @Amina in an indigo headwrap inside a sunlit Lagos gallery',
  },
  {
    label: 'Voice Sync',
    mode: 'lipsync',
    model: 'pi-1.5-turbo',
    presetPrompt: 'Expressive African podcast host @Zainab speaking directly to camera with studio key light',
  },
]

const MODEL_OPTIONS = [
  { id: 'pi-1.5-turbo', label: 'Pictura 1.5 Turbo', tag: 'Fast · High detail' },
  { id: 'pi-1.0', label: 'Pictura 1.0', tag: 'Classic editorial' },
]

const GALLERY_REFS: Array<{ id: string; label: string; url: string }> = [
  { id: 'ref-runner', label: '@Image 1', url: '/images/african/lagos-runner.jpg' },
  { id: 'ref-zainab', label: '@Zainab', url: '/images/african/zainab.jpg' },
  { id: 'ref-tunde', label: '@Tunde', url: '/images/african/tunde.jpg' },
  { id: 'ref-amina', label: '@Amina', url: '/images/african/amina.jpg' },
]

const INITIAL_SHOWCASE_HISTORY: MediaGenerationRecord[] = [
  {
    id: 'showcase-1',
    mode: 'image',
    prompt: 'Afrofuturist runner crossing Lagos twilight overpass in streetwear and warm copper accents',
    model: 'Pictura 1.5 Turbo',
    aspectRatio: '16:9',
    mediaUrl: '/images/african/lagos-runner.jpg',
    mediaType: 'image',
    createdAt: 'Featured Sample',
  },
  {
    id: 'showcase-2',
    mode: 'image',
    prompt: 'Editorial portrait of @Zainab in espresso knitwear with warm terracotta rim light',
    model: 'Pictura 1.5 Turbo',
    aspectRatio: '1:1',
    mediaUrl: '/images/african/zainab.jpg',
    mediaType: 'image',
    createdAt: 'Featured Sample',
  },
]

export function VoiceImageVideoStudio({ audioHistory = [] }: { audioHistory?: StudioGenerationItem[] }) {
  const [lipSyncCapability, setLipSyncCapability] = useState<{ credits: number } | null>(null)
  const [activeTab, setActiveTab] = useState<ExploreTab>('explore')
  const [composerMode, setComposerMode] = useState<ComposerMode>('image')
  const [prompt, setPrompt] = useState('')
  const [selectedModel, setSelectedModel] = useState('pi-1.5-turbo')
  const [modelMenuOpen, setModelMenuOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16'>('1:1')
  const [helpOpen, setHelpOpen] = useState(false)
  const [showcaseOpen, setShowcaseOpen] = useState(false)
  const [avatarsModalOpen, setAvatarsModalOpen] = useState(false)
  const [refPickerOpen, setRefPickerOpen] = useState(false)

  const [references, setReferences] = useState<ReferenceItem[]>([
    {
      id: 'ref-default-1',
      label: '@Image 1',
      url: '/images/african/lagos-runner.jpg',
    },
  ])
  const [history, setHistory] = useState<MediaGenerationRecord[]>(INITIAL_SHOWCASE_HISTORY)
  const [enhancing, setEnhancing] = useState(false)
  const [generating, setGenerating] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const modelMenuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const token = localStorage.getItem('pictura_session')
    fetch('/api/generate/lip-sync?capabilities=1', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: controller.signal,
      cache: 'no-store',
    }).then(async response => {
      if (!response.ok) return
      const data = await response.json()
      if (data.configured === true && typeof data.credits === 'number') {
        setLipSyncCapability({ credits: data.credits })
      }
    }).catch(() => { /* Fail closed: unavailable capability never shows controls. */ })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutsideClick)
    return () => document.removeEventListener('mousedown', onOutsideClick)
  }, [])

  const selectedModelMeta =
    MODEL_OPTIONS.find((m) => m.id === selectedModel) || MODEL_OPTIONS[0]

  const attachReference = (item: { label: string; url: string; file?: File }) => {
    setReferences((prev) => {
      if (prev.some((r) => r.url === item.url)) return prev
      const nextLabel = item.label || `@Image ${prev.length + 1}`
      return [...prev.slice(0, MAX_REFERENCES - 1), { id: `ref-${Date.now()}`, ...item, label: nextLabel }]
    })
    setPrompt((prev) =>
      prev.includes(item.label) ? prev : `${prev ? `${prev.trim()} ` : ''}${item.label} `
    )
  }

  const handleAttachAvatar = (avatar: ConsistentAvatar) => {
    attachReference({ label: avatar.handle, url: avatar.avatar })
    setAvatarsModalOpen(false)
    toast.success(`Attached consistent character ${avatar.handle}`)
  }

  const handleUploadRefFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const objectUrl = URL.createObjectURL(file)
    const nextIdx = references.length + 1
    attachReference({
      label: `@Image ${nextIdx}`,
      url: objectUrl,
      file,
    })
    setRefPickerOpen(false)
    toast.success(`Added @Image ${nextIdx} reference`)
    e.target.value = ''
  }

  const handleEnhancePrompt = async () => {
    const base =
      prompt.trim() ||
      'Editorial African studio visual of @Image 1 with warm natural daylight and subtle terracotta accents'
    setEnhancing(true)
    try {
      const res = await fetch('/api/improve-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: base,
          mode: composerMode === 'video' ? 'video' : 'image',
          force: true,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        const improved = data?.improvedPrompt || data?.prompt
        if (typeof improved === 'string' && improved.trim()) {
          setPrompt(improved.trim())
          toast.success('Enhanced prompt for studio fidelity')
          return
        }
      }
      setPrompt(
        `${base}, warm natural studio daylight, clean editorial framing, subtle terracotta highlights, sharp 85mm detail`
      )
      toast.success('Refined prompt with studio lighting cues')
    } catch {
      setPrompt(
        `${base}, warm natural studio daylight, clean editorial framing, subtle terracotta highlights, sharp 85mm detail`
      )
      toast.success('Refined prompt with studio lighting cues')
    } finally {
      setEnhancing(false)
    }
  }

  const handleSubmitGeneration = async () => {
    const finalPrompt = prompt.trim()
    if (!finalPrompt) {
      toast.error('Describe your image or tap a quick preset chip first')
      return
    }

    setGenerating(true)
    const requestId = `iv-${Date.now()}`

    try {
      if (composerMode === 'video') {
        const res = await fetch('/api/generate/video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestId,
            prompt: finalPrompt,
            model: selectedModel,
            imageUrl: references[0]?.url,
          }),
        })
        const data = await res.json().catch(() => ({}))
        const mediaUrl = data?.videoUrl || data?.url || data?.imageUrl
        if (res.ok && mediaUrl) {
          const item: MediaGenerationRecord = {
            id: requestId,
            mode: composerMode,
            prompt: finalPrompt,
            model: selectedModelMeta.label,
            aspectRatio,
            mediaUrl,
            mediaType: data?.videoUrl ? 'video' : 'image',
            createdAt: 'Just now',
          }
          setHistory((prev) => [item, ...prev])
          setActiveTab('history')
          toast.success('Generated visual sequence')
          return
        }
        toast.error(data?.error || 'Video generation is unavailable right now. Please try again.')
      } else if (references[0]?.file) {
        const form = new FormData()
        form.append('requestId', requestId)
        form.append('prompt', finalPrompt)
        form.append('model', selectedModel)
        form.append('image', references[0].file)
        const res = await fetch('/api/generate/image-to-image', {
          method: 'POST',
          body: form,
        })
        const data = await res.json().catch(() => ({}))
        const mediaUrl = data?.imageUrl || data?.url || data?.image?.url
        if (res.ok && mediaUrl) {
          const item: MediaGenerationRecord = {
            id: requestId,
            mode: composerMode,
            prompt: finalPrompt,
            model: selectedModelMeta.label,
            aspectRatio,
            mediaUrl,
            mediaType: 'image',
            createdAt: 'Just now',
          }
          setHistory((prev) => [item, ...prev])
          setActiveTab('history')
          toast.success('Image generated from reference')
          return
        }
        toast.error(data?.error || 'Image generation service is busy — try again shortly')
        return
      } else {
        let effectivePrompt = finalPrompt
        if (composerMode === 'agent') {
          try {
            const improveRes = await fetch('/api/improve-prompt', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ prompt: finalPrompt, mode: 'image', force: true }),
            })
            if (improveRes.ok) {
              const improvedData = await improveRes.json().catch(() => ({}))
              if (typeof improvedData?.improvedPrompt === 'string' && improvedData.improvedPrompt.trim()) {
                effectivePrompt = improvedData.improvedPrompt.trim()
                setPrompt(effectivePrompt)
              }
            }
          } catch {
            // Proceed with original prompt
          }
        }
        const res = await fetch('/api/generate/text-to-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestId,
            prompt: `${effectivePrompt} (aspect ratio ${aspectRatio})`,
            model: selectedModel,
          }),
        })
        const data = await res.json().catch(() => ({}))
        const mediaUrl = data?.imageUrl || data?.url || data?.image?.url
        if (res.ok && mediaUrl) {
          const item: MediaGenerationRecord = {
            id: requestId,
            mode: composerMode,
            prompt: effectivePrompt,
            model: composerMode === 'agent' ? `${selectedModelMeta.label} · Agent` : selectedModelMeta.label,
            aspectRatio,
            mediaUrl,
            mediaType: 'image',
            createdAt: 'Just now',
          }
          setHistory((prev) => [item, ...prev])
          setActiveTab('history')
          toast.success(
            composerMode === 'agent'
              ? 'Agent refined and generated your visual'
              : 'Image generated in Pictura Studio'
          )
          return
        }
        toast.error(data?.error || 'Could not generate right now — please try again')
      }
    } catch {
      toast.error('Network error while contacting Pictura Studio')
    } finally {
      setGenerating(false)
    }
  }

  if (composerMode === 'lipsync' && lipSyncCapability) {
    return <VoiceLipSyncStudio audioHistory={audioHistory} credits={lipSyncCapability.credits} onBack={() => setComposerMode('image')} />
  }

  return (
    <div className="voice-media-layout w-full pb-6">
      {/* Upper Warm Light Canvas Card (Explore / History + Quick Chips + Avatars) */}
      <div className="voice-media-explore voice-surface rounded-[26px] p-5 sm:p-7 space-y-5">
        {/* Sub-Tabs Row: Explore | History + ? + Trophy */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <button
              type="button"
              aria-pressed={activeTab === 'explore'}
              onClick={() => setActiveTab('explore')}
              className={`relative pb-2 text-base font-semibold transition-colors ${
                activeTab === 'explore'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Explore</span>
              {activeTab === 'explore' && (
                <span className="absolute left-1/2 -translate-x-1/2 bottom-0 h-0.5 w-6 rounded-full bg-primary" />
              )}
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'history'}
              onClick={() => setActiveTab('history')}
              className={`relative pb-2 text-base font-semibold transition-colors ${
                activeTab === 'history'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>History</span>
              {activeTab === 'history' && (
                <span className="absolute left-1/2 -translate-x-1/2 bottom-0 h-0.5 w-6 rounded-full bg-primary" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setHelpOpen((prev) => !prev)
                setShowcaseOpen(false)
              }}
              aria-label="Image and Video guide"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground transition-colors"
            >
              <HelpCircle className="h-[22px] w-[22px]" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowcaseOpen((prev) => !prev)
                setHelpOpen(false)
              }}
              aria-label="Featured creator showcase"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground transition-colors"
            >
              <Trophy className="h-[22px] w-[22px]" />
            </button>
          </div>
        </div>

        {/* Guide Popover */}
        {helpOpen && (
          <div className="rounded-2xl border border-border bg-secondary/50 p-4 text-xs text-muted-foreground space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-foreground">How @References Work</p>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close guide"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="leading-relaxed">
              Pick an African Avatar or upload your own reference frame, then mention{' '}
              <span className="font-mono text-primary">@Image 1</span> or{' '}
              <span className="font-mono text-primary">@Zainab</span> in your prompt to keep
              facial identity and styling consistent across scenes.
            </p>
          </div>
        )}

        {/* Showcase Banner */}
        {showcaseOpen && (
          <div className="rounded-2xl border border-primary/35 bg-primary/8 p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-primary">Lagos Creator Showcase</p>
              <p className="text-xs text-muted-foreground">
                Explore full multi-model canvas controls inside Pictura Studio.
              </p>
            </div>
            <Link
              href="/studio"
              prefetch={false}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-foreground px-3.5 text-xs font-semibold text-background hover:bg-primary transition-colors shrink-0"
            >
              <span>Full Studio</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        )}

        {activeTab === 'explore' ? (
          <>
            {/* Quick Preset + Chips */}
            <div className="voice-media-chips flex items-center gap-2">
              {lipSyncCapability && <button type="button" onClick={() => setComposerMode('lipsync')}
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs font-medium text-foreground hover:text-primary">
                <Plus className="h-3.5 w-3.5 text-primary" /> Lip sync
              </button>}
              {QUICK_CHIPS.filter((chip) => chip.mode !== 'lipsync').map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setComposerMode(chip.mode)
                    if (chip.model) setSelectedModel(chip.model)
                    setPrompt(chip.presetPrompt)
                    toast.success(`Loaded ${chip.label} preset`)
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-xs sm:text-sm font-medium text-foreground hover:border-primary hover:bg-secondary/60 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5 text-primary" />
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>

            {/* Avatars Feature Card (3 overlapping African portraits in warm light card) */}
            <div className="voice-avatar-feature rounded-[22px] border border-border bg-background p-5 sm:p-6 flex flex-row items-center justify-between gap-4">
              <div className="space-y-2.5 min-w-0">
                <div className="flex items-center gap-2">
                  <UserRound className="h-6 w-6 text-primary" />
                  <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
                    Avatars
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-snug max-w-[240px]">
                  Add a familiar face to your next scene
                </p>
                <button
                  type="button"
                  onClick={() => setAvatarsModalOpen(true)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-card px-4 text-xs sm:text-sm font-medium text-foreground hover:border-primary transition-colors"
                >
                  <span>View all</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAvatarsModalOpen(true)}
                aria-label="Open African avatars gallery"
                className="relative flex items-center justify-end self-end sm:self-auto shrink-0 py-2 pr-1 group"
              >
                <img
                  src="/images/african/tunde.jpg"
                  alt="Tunde Adeyemi avatar"
                  referrerPolicy="no-referrer"
                  className="h-14 w-12 sm:h-18 sm:w-16 rounded-xl object-cover object-top border-2 border-card -rotate-6 translate-y-2 group-hover:-translate-x-1 transition-transform"
                />
                <img
                  src="/images/african/zainab.jpg"
                  alt="Zainab Bello avatar"
                  referrerPolicy="no-referrer"
                  className="relative z-10 h-20 w-16 sm:h-26 sm:w-22 rounded-2xl object-cover object-top border-2 border-primary/70 -mx-3 group-hover:scale-105 transition-transform"
                />
                <img
                  src="/images/african/amina.jpg"
                  alt="Amina Diallo avatar"
                  referrerPolicy="no-referrer"
                  className="h-16 w-14 sm:h-22 sm:w-18 rounded-xl object-cover object-top border-2 border-card rotate-6 translate-y-2 group-hover:translate-x-1 transition-transform"
                />
              </button>
            </div>
          </>
        ) : (
          /* History Tab Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-border bg-background overflow-hidden"
              >
                <div className="relative aspect-[4/3] bg-secondary">
                  {item.mediaType === 'video' ? (
                    <video
                      src={item.mediaUrl}
                      controls
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={item.mediaUrl}
                      alt={item.prompt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  )}
                  <a
                    href={item.mediaUrl}
                    download={`pictura-${item.id}.jpg`}
                    aria-label="Download media"
                    className="absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-card/90 text-foreground border border-border hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="font-semibold text-primary">{item.model}</span>
                    <span>{item.createdAt}</span>
                  </div>
                  <p className="text-xs text-foreground line-clamp-2">{item.prompt}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Interactive Composer Sheet (Warm Light Pictura Card) */}
      <div className="voice-media-composer voice-surface rounded-[26px] p-4 sm:p-6 space-y-4">
        {/* Top Row: Segmented Mode Tabs + Refine + History + Clear */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="inline-flex items-center rounded-full bg-secondary p-1 min-w-0">
            {(
              [
                { id: 'image', label: 'Image' },
                { id: 'video', label: 'Video' },
                { id: 'agent', label: 'Assist' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={composerMode === tab.id}
                onClick={() => setComposerMode(tab.id)}
                className={`rounded-full px-2.5 sm:px-4 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors ${
                  composerMode === tab.id
                    ? 'bg-card text-foreground font-semibold '
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              disabled={enhancing}
              onClick={handleEnhancePrompt}
              aria-label="Refine prompt"
              title="Refine prompt"
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-primary transition-colors"
            >
              {enhancing ? (
                <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
              ) : (
                <Type className="h-5 w-5" />
              )}
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'history'}
              onClick={() => setActiveTab('history')}
              aria-label="Open media history"
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <History className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPrompt('')
                toast.info('Cleared prompt')
              }}
              aria-label="Clear prompt"
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>
        </div>

        {/* Reference Tray */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5">
          {references.map((refItem) => (
            <div
              key={refItem.id}
              className="relative h-24 w-24 shrink-0 rounded-2xl overflow-hidden border border-border bg-secondary"
            >
              <img
                src={refItem.url}
                alt={refItem.label}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-foreground/80 px-2 py-1.5">
                <span className="text-[11px] font-semibold text-white truncate block">
                  {refItem.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setReferences((prev) => prev.filter((r) => r.id !== refItem.id))
                }
                aria-label={`Remove ${refItem.label}`}
                className="voice-ref-action group absolute right-0 top-0 flex items-start justify-end p-1.5"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-card text-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <X className="h-3 w-3" strokeWidth={2} />
                </span>
              </button>
            </div>
          ))}

          <div className="relative h-24 w-24 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadRefFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => setRefPickerOpen((prev) => !prev)}
              className="h-full w-full rounded-2xl border border-border bg-secondary/60 hover:border-primary flex flex-col items-center justify-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ImageIcon className="h-6 w-6" />
              <span className="text-[11px] font-medium">Image refs</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload image reference from device"
              className="voice-ref-action group absolute right-0 top-0 flex items-start justify-end p-1.5"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-border bg-card text-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <MoreHorizontal className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        </div>

        {/* Inline Reference Quick Picker */}
        {refPickerOpen && (
          <div className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Pick a Pictura Reference or Upload
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-full bg-foreground px-3 py-1 text-[11px] font-semibold text-background hover:bg-primary transition-colors"
              >
                Upload File
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {GALLERY_REFS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    attachReference({ label: g.label, url: g.url })
                    setRefPickerOpen(false)
                    toast.success(`Attached ${g.label}`)
                  }}
                  className="group relative aspect-square rounded-xl overflow-hidden border border-border hover:border-primary"
                >
                  <img
                    src={g.url}
                    alt={g.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-black/70 py-0.5 text-[10px] font-medium text-white text-center">
                    {g.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Prompt Input */}
        <textarea
          aria-label="Visual prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder={
            composerMode === 'video'
              ? 'Describe camera motion, lighting, and scene using @...'
              : composerMode === 'lipsync'
                ? 'Describe your talking character scene and narration tone using @...'
                : composerMode === 'agent'
                  ? 'Give the Creative Agent a rough idea — it will expand and render it...'
                  : 'Describe your image or reference by using @...'
          }
          className="w-full resize-none bg-transparent text-sm sm:text-base text-foreground placeholder:text-muted-foreground focus:outline-none leading-relaxed"
        />

        {/* Settings Popover (Aspect Ratio) */}
        {settingsOpen && (
          <div className="rounded-2xl border border-border bg-secondary/50 p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Frame Ratio</span>
            <div className="flex items-center gap-1.5">
              {(['1:1', '16:9', '9:16'] as const).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    aspectRatio === ratio
                      ? 'bg-foreground text-background font-semibold'
                      : 'border border-border bg-card text-foreground hover:border-primary'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Controls Bar: Model Selector (Aperture icon) + Settings + Submit ↑ */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border">
          <div className="flex items-center gap-2 pt-2">
            <div ref={modelMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setModelMenuOpen((prev) => !prev)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-secondary/70 px-3.5 text-xs sm:text-sm font-medium text-foreground hover:border-primary transition-colors"
              >
                <Aperture className="h-4 w-4 text-primary" />
                <span>{selectedModelMeta.label}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>

              {modelMenuOpen && (
                <div className="absolute left-0 bottom-12 z-30 w-56 rounded-2xl border border-border bg-card p-1.5 space-y-1">
                  {MODEL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedModel(opt.id)
                        setModelMenuOpen(false)
                      }}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left transition-colors ${
                        selectedModel === opt.id
                          ? 'bg-secondary text-foreground'
                          : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold text-foreground">{opt.label}</p>
                        <p className="text-[10px] text-muted-foreground">{opt.tag}</p>
                      </div>
                      {selectedModel === opt.id && (
                        <Check className="h-3.5 w-3.5 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Generation frame settings"
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                settingsOpen
                  ? 'border-primary bg-primary/12 text-primary'
                  : 'border-border bg-secondary/70 text-foreground hover:border-primary'
              }`}
            >
              <SlidersHorizontal className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <span className="voice-ref-slots inline-flex items-center gap-1.5 text-sm text-muted-foreground"
              aria-label={`${Math.max(0, MAX_REFERENCES - references.length)} image reference slots left`}>
              <ImageStackIcon className="h-[18px] w-[18px]" />
              <span aria-hidden="true">{Math.max(0, MAX_REFERENCES - references.length)} left</span>
            </span>
            <button
              type="button"
              disabled={generating || !prompt.trim()}
              onClick={handleSubmitGeneration}
              aria-label="Generate visual"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-foreground text-background hover:bg-primary disabled:bg-primary/35 disabled:text-background disabled:opacity-100 transition-colors"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-5 w-5" strokeWidth={2} />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Consistent African Avatars Modal (Warm Light Card) */}
      {avatarsModalOpen && (
        <VoiceSheet open onClose={() => setAvatarsModalOpen(false)} title="Consistent African Avatars"
          className="voice-avatar-sheet sm:max-w-2xl flex flex-col overflow-hidden p-5 sm:p-6 gap-4">
            <div className="flex shrink-0 items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-foreground">Consistent African Avatars</h3>
                <p className="text-xs text-muted-foreground">
                  Tap any character to attach their @handle into your prompt
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAvatarsModalOpen(false)}
                aria-label="Close avatars modal"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 overflow-y-auto grid grid-cols-1 min-[400px]:grid-cols-2 sm:grid-cols-3 gap-3">
              {CONSISTENT_AFRICAN_AVATARS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => handleAttachAvatar(av)}
                  className="group text-left rounded-2xl border border-border bg-background overflow-hidden hover:border-primary transition-colors"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-secondary">
                    <img
                      src={av.avatar}
                      alt={av.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-foreground break-words">
                        {av.name}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-primary">
                        {av.handle}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground break-words">{av.style}</p>
                  </div>
                </button>
              ))}
            </div>
        </VoiceSheet>
      )}
    </div>
  )
}
