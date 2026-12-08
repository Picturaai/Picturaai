'use client'

import React, { useState, useRef } from 'react'
import Link from 'next/link'
import {
  Plus,
  HelpCircle,
  Trophy,
  UserRound,
  ChevronRight,
  ChevronDown,
  Wand2,
  History,
  X,
  Image as ImageIcon,
  MoreHorizontal,
  SlidersHorizontal,
  ArrowUp,
  Loader2,
  Download,
  Sparkles,
  Check,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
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
    presetPrompt: 'Editorial Lagos twilight portrait of @Zainab in dark obsidian silk and warm copper lighting',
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
    presetPrompt: 'Ultra-detailed Afrofuturist studio visual of @Image 1 with terracotta rim lighting',
  },
  {
    label: 'Pictura 1.0',
    mode: 'image',
    model: 'pi-1.0',
    presetPrompt: 'Warm editorial photography of @Amina in an indigo headwrap inside a dark mahogany gallery',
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
    prompt: 'Afrofuturist runner crossing Lagos twilight overpass in obsidian streetwear and warm copper accents',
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

export function VoiceImageVideoStudio() {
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

  const selectedModelMeta =
    MODEL_OPTIONS.find((m) => m.id === selectedModel) || MODEL_OPTIONS[0]

  const attachReference = (item: { label: string; url: string; file?: File }) => {
    setReferences((prev) => {
      if (prev.some((r) => r.url === item.url)) return prev
      const nextLabel = item.label || `@Image ${prev.length + 1}`
      return [...prev.slice(0, 3), { id: `ref-${Date.now()}`, ...item, label: nextLabel }]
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
      'Editorial African studio visual of @Image 1 in rich obsidian shadows and warm terracotta highlights'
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
        `${base}, cinematic dark espresso studio backdrop, subtle warm terracotta rim lighting, sharp 85mm editorial detail`
      )
      toast.success('Refined prompt with studio lighting cues')
    } catch {
      setPrompt(
        `${base}, cinematic dark espresso studio backdrop, subtle warm terracotta rim lighting, sharp 85mm editorial detail`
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
      if (composerMode === 'video' || composerMode === 'lipsync') {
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
        toast.info(data?.error || 'Opened in History preview with your reference frame')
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
        const res = await fetch('/api/generate/text-to-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestId,
            prompt: `${finalPrompt} (aspect ratio ${aspectRatio})`,
            model: selectedModel,
          }),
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
          toast.success('Image generated in Pictura Studio')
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

  return (
    <div className="max-w-2xl mx-auto w-full space-y-5 pb-6">
      {/* Upper Dark Canvas Card (Matches Screenshot 2's Explore / History + Quick Chips + Avatars) */}
      <div className="rounded-[26px] border border-[#2C221D] bg-[#161210] text-[#FAF6F0] p-5 sm:p-6 space-y-5 shadow-xl">
        {/* Sub-Tabs Row: Explore | History + ? + Trophy */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className={`relative pb-2 text-base font-semibold transition-colors ${
                activeTab === 'explore'
                  ? 'text-[#FAF6F0]'
                  : 'text-[#8F8073] hover:text-[#D9CBBF]'
              }`}
            >
              <span>Explore</span>
              {activeTab === 'explore' && (
                <span className="absolute left-1/2 -translate-x-1/2 bottom-0 h-0.5 w-6 rounded-full bg-[#C87941]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`relative pb-2 text-base font-semibold transition-colors ${
                activeTab === 'history'
                  ? 'text-[#FAF6F0]'
                  : 'text-[#8F8073] hover:text-[#D9CBBF]'
              }`}
            >
              <span>History</span>
              {activeTab === 'history' && (
                <span className="absolute left-1/2 -translate-x-1/2 bottom-0 h-0.5 w-6 rounded-full bg-[#C87941]" />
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
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2F241E] bg-[#1E1815] text-[#CBBCAE] hover:border-[#C87941] hover:text-[#FAF6F0] transition-colors"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowcaseOpen((prev) => !prev)
                setHelpOpen(false)
              }}
              aria-label="Featured creator showcase"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2F241E] bg-[#1E1815] text-[#CBBCAE] hover:border-[#C87941] hover:text-[#FAF6F0] transition-colors"
            >
              <Trophy className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Guide Popover */}
        {helpOpen && (
          <div className="rounded-2xl border border-[#382C25] bg-[#1E1815] p-4 text-xs text-[#D5C8BB] space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-[#FAF6F0]">How @References Work</p>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="text-[#9E8F81] hover:text-[#FAF6F0]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="leading-relaxed">
              Pick an African Avatar or upload your own reference frame, then mention{' '}
              <span className="font-mono text-[#E8A977]">@Image 1</span> or{' '}
              <span className="font-mono text-[#E8A977]">@Zainab</span> in your prompt to keep
              facial identity and styling consistent across scenes.
            </p>
          </div>
        )}

        {/* Showcase Banner */}
        {showcaseOpen && (
          <div className="rounded-2xl border border-[#C87941]/40 bg-[#211915] p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[#E8A977]">Lagos Creator Showcase</p>
              <p className="text-xs text-[#CFC2B5]">
                Explore full multi-model canvas controls inside Pictura Studio.
              </p>
            </div>
            <Link
              href="/studio"
              prefetch={false}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-[#C87941] px-3.5 text-xs font-semibold text-[#161210] shrink-0"
            >
              <span>Full Studio</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        )}

        {activeTab === 'explore' ? (
          <>
            {/* 2 Rows of Quick Preset + Chips (Matches Screenshot 2) */}
            <div className="flex flex-wrap gap-2">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setComposerMode(chip.mode)
                    if (chip.model) setSelectedModel(chip.model)
                    setPrompt(chip.presetPrompt)
                    toast.success(`Loaded ${chip.label} preset`)
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#342821] bg-[#1E1815] px-3.5 text-xs sm:text-sm font-medium text-[#EFE7DE] hover:border-[#C87941] hover:bg-[#261E1A] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5 text-[#C87941]" />
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>

            {/* Avatars Feature Card (Matches Screenshot 2 with 3 overlapping African portraits) */}
            <div className="rounded-[22px] border border-[#342821] bg-[#1D1714] p-5 flex items-center justify-between gap-4 overflow-hidden">
              <div className="space-y-2.5 min-w-0">
                <div className="flex items-center gap-2">
                  <UserRound className="h-5 w-5 text-[#E4A876]" />
                  <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-[#FAF6F0]">
                    Avatars
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-[#B7A89B] leading-snug max-w-[175px]">
                  Keep characters consistent
                </p>
                <button
                  type="button"
                  onClick={() => setAvatarsModalOpen(true)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-[#3D3028] bg-[#261E1A] px-4 text-xs sm:text-sm font-medium text-[#FAF6F0] hover:border-[#C87941] transition-colors"
                >
                  <span>View all</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* 3 Overlapping African Studio Portrait Cards (Exact fan arrangement of Screenshot 2) */}
              <button
                type="button"
                onClick={() => setAvatarsModalOpen(true)}
                aria-label="Open African avatars gallery"
                className="relative flex items-center justify-end shrink-0 py-2 pr-1 group"
              >
                <img
                  src="/images/african/tunde.jpg"
                  alt="Tunde Adeyemi avatar"
                  referrerPolicy="no-referrer"
                  className="h-14 w-12 sm:h-16 sm:w-14 rounded-xl object-cover object-top border-2 border-[#1D1714] -rotate-6 translate-y-2 group-hover:-translate-x-1 transition-transform"
                />
                <img
                  src="/images/african/zainab.jpg"
                  alt="Zainab Bello avatar"
                  referrerPolicy="no-referrer"
                  className="relative z-10 h-20 w-16 sm:h-24 sm:w-20 rounded-2xl object-cover object-top border-2 border-[#C87941]/70 -mx-3 shadow-xl group-hover:scale-105 transition-transform"
                />
                <img
                  src="/images/african/amina.jpg"
                  alt="Amina Diallo avatar"
                  referrerPolicy="no-referrer"
                  className="h-16 w-14 sm:h-20 sm:w-16 rounded-xl object-cover object-top border-2 border-[#1D1714] rotate-6 translate-y-2 group-hover:translate-x-1 transition-transform"
                />
              </button>
            </div>
          </>
        ) : (
          /* History Tab Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#312620] bg-[#1C1613] overflow-hidden"
              >
                <div className="relative aspect-[4/3] bg-[#120E0C]">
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
                    className="absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#161210]/85 text-[#FAF6F0] hover:bg-[#C87941] hover:text-[#161210] transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#B5A699]">
                    <span className="font-semibold text-[#E4A876]">{item.model}</span>
                    <span>{item.createdAt}</span>
                  </div>
                  <p className="text-xs text-[#E7DDD3] line-clamp-2">{item.prompt}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Interactive Composer Sheet (Matches Screenshot 2's bottom sheet) */}
      <div className="rounded-[26px] border border-[#332720] bg-[#1B1512] text-[#FAF6F0] p-4 sm:p-5 space-y-4 shadow-2xl">
        {/* Top Row: Segmented Mode Tabs + Magic Enhance + History + Clear */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="inline-flex items-center rounded-full bg-[#261E1A] p-0.5 sm:p-1 border border-[#352922] min-w-0">
            {(
              [
                { id: 'image', label: 'Image' },
                { id: 'video', label: 'Video' },
                { id: 'lipsync', label: 'Lip sync' },
                { id: 'agent', label: 'Agent' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setComposerMode(tab.id)}
                className={`rounded-full px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors ${
                  composerMode === tab.id
                    ? 'bg-[#FAF6F0] text-[#161210] font-semibold'
                    : 'text-[#BDB0A3] hover:text-[#FAF6F0]'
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
              aria-label="Enhance prompt"
              title="Enhance prompt"
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full text-[#D9CBBF] hover:bg-[#2A201B] hover:text-[#E8A977] transition-colors"
            >
              {enhancing ? (
                <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
              ) : (
                <Wand2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              aria-label="Open media history"
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full text-[#D9CBBF] hover:bg-[#2A201B] hover:text-[#FAF6F0] transition-colors"
            >
              <History className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPrompt('')
                toast.info('Cleared prompt')
              }}
              aria-label="Clear prompt"
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full text-[#D9CBBF] hover:bg-[#2A201B] hover:text-[#FAF6F0] transition-colors"
            >
              <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>
        </div>

        {/* Reference Tray: @Image 1 card + Image refs tile (Exact Screenshot 2 structure) */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5">
          {references.map((refItem) => (
            <div
              key={refItem.id}
              className="relative h-24 w-24 shrink-0 rounded-2xl overflow-hidden border border-[#3A2D25] bg-[#120E0C]"
            >
              <img
                src={refItem.url}
                alt={refItem.label}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2 py-1.5">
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
                className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#FAF6F0] text-[#161210] hover:bg-[#C87941] transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}

          {/* Image refs upload / gallery picker tile */}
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
              className="h-full w-full rounded-2xl border border-[#382C25] bg-[#241C18] hover:border-[#C87941] flex flex-col items-center justify-center gap-1.5 text-[#C8B9AB] hover:text-[#FAF6F0] transition-colors"
            >
              <ImageIcon className="h-5 w-5" />
              <span className="text-[11px] font-medium">Image refs</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload image reference from device"
              className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#FAF6F0] text-[#161210] hover:bg-[#C87941] transition-colors"
            >
              <MoreHorizontal className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Inline Reference Quick Picker */}
        {refPickerOpen && (
          <div className="rounded-2xl border border-[#352922] bg-[#161210] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#FAF6F0]">
                Pick a Pictura Reference or Upload
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-full bg-[#C87941] px-3 py-1 text-[11px] font-semibold text-[#161210]"
              >
                Upload File
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {GALLERY_REFS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    attachReference({ label: g.label, url: g.url })
                    setRefPickerOpen(false)
                    toast.success(`Attached ${g.label}`)
                  }}
                  className="group relative aspect-square rounded-xl overflow-hidden border border-[#342821] hover:border-[#C87941]"
                >
                  <img
                    src={g.url}
                    alt={g.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-[10px] font-medium text-white text-center">
                    {g.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Prompt Input */}
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={2}
          placeholder="Describe your image or reference by using @..."
          className="w-full resize-none bg-transparent text-sm sm:text-base text-[#FAF6F0] placeholder:text-[#8E7F72] focus:outline-none leading-relaxed"
        />

        {/* Settings Popover (Aspect Ratio) */}
        {settingsOpen && (
          <div className="rounded-2xl border border-[#352922] bg-[#161210] p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#CBBCAE]">Frame Ratio</span>
            <div className="flex items-center gap-1.5">
              {(['1:1', '16:9', '9:16'] as const).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    aspectRatio === ratio
                      ? 'bg-[#C87941] text-[#161210] font-semibold'
                      : 'border border-[#352922] bg-[#221B17] text-[#D8CBBF]'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Controls Bar: Model Selector + Settings Sliders + Submit ↑ */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setModelMenuOpen((prev) => !prev)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#362A23] bg-[#261E1A] px-3.5 text-xs sm:text-sm font-medium text-[#FAF6F0] hover:border-[#C87941] transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#E4A876]" />
                <span>{selectedModelMeta.label}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#A99A8D]" />
              </button>

              {modelMenuOpen && (
                <div className="absolute left-0 bottom-12 z-30 w-56 rounded-2xl border border-[#382C25] bg-[#161210] p-1.5 shadow-2xl space-y-1">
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
                          ? 'bg-[#2A201B] text-[#FAF6F0]'
                          : 'text-[#CBBCAE] hover:bg-[#211A16]'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold">{opt.label}</p>
                        <p className="text-[10px] text-[#9A8B7E]">{opt.tag}</p>
                      </div>
                      {selectedModel === opt.id && (
                        <Check className="h-3.5 w-3.5 text-[#E8A977]" />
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
                  ? 'border-[#C87941] bg-[#C87941]/20 text-[#FAF6F0]'
                  : 'border-[#362A23] bg-[#261E1A] text-[#DFD3C6] hover:border-[#C87941]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleSubmitGeneration}
            aria-label="Generate visual"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C87941] text-[#161210] hover:bg-[#D8884F] disabled:opacity-50 transition-colors"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4 stroke-[2.5]" />
            )}
          </button>
        </div>
      </div>

      {/* Consistent African Avatars Modal */}
      {avatarsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-[26px] border border-[#352922] bg-[#161210] text-[#FAF6F0] p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Consistent African Avatars</h3>
                <p className="text-xs text-[#A99A8D]">
                  Tap any character to attach their @handle into your prompt
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAvatarsModalOpen(false)}
                aria-label="Close avatars modal"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#241C18] text-[#D4C6B9] hover:text-[#FAF6F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {CONSISTENT_AFRICAN_AVATARS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => handleAttachAvatar(av)}
                  className="group text-left rounded-2xl border border-[#312620] bg-[#1E1815] overflow-hidden hover:border-[#C87941] transition-colors"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#120E0C]">
                    <img
                      src={av.avatar}
                      alt={av.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[#FAF6F0] truncate">
                        {av.name}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-[#E8A977]">
                        {av.handle}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A49588] truncate">{av.style}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
