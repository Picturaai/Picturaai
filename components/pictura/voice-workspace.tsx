'use client'

import React, { useState, useEffect, useRef } from 'react'
import { VoiceSheet, VoiceRouteLoader } from './voice-studio-primitives'
import './voice-studio.css'
import Link from 'next/link'
import {
  Home,
  AudioLines,
  History,
  PanelLeft,
  X,
  Search,
  Play,
  Pause,
  ChevronRight,
  ChevronDown,
  Languages,
  Plus,
  CreditCard,
  FolderOpen,
  LogOut,
  Check,
  KeyRound,
  LayoutDashboard,
  Rocket,
  MoreHorizontal,
  Info,
} from './voice-studio-icons'
import {
  VoicesIcon, CreateVoiceIcon, AudiobookIcon, TextToSpeechIcon, ImageVideoIcon, SoundEffectsIcon,
  StemSplitterIcon, SpeechToTextIcon, CreativeWorkspaceIcon, ChevronsUpDownIcon, PicturaWaveIcon, WaveMarkIcon,
} from './voice-studio-icons'
import { toast } from 'sonner'
import { StudioLogo } from './voice-studio-icons'
import { Navbar } from './navbar'
import {
  CURATED_VOICE_PERSONAS,
  VOICE_LANGUAGES,
  type VoicePersona,
  type FishTtsModel,
  type FishAudioFormat,
} from '@/lib/fish-audio'
import {
  formatShortTimestamp,
  upsertCloneDraft,
  parseCloneDrafts,
  CLONE_DRAFTS_STORAGE_KEY,
  type CloneDraft,
  type StudioGenerationItem,
} from '@/lib/voice-studio-utils'
import type { AfricanStoryTemplate } from '@/lib/african-story-samples'
import { useGeoPricing } from '@/hooks/use-geo-pricing'
import { VoiceWorkbench, type VoiceWorkbenchTab } from './voice-workbench'
import {
  VoiceMethodPicker,
  VoiceDesignStudio,
  SoundEffectsStudio,
  StemSplitterStudio,
  GenerationHistoryView,
} from './voice-creative-views'
import { VoiceAudiobooksStudio } from './voice-audiobooks-studio'
import { VoiceImageVideoStudio } from './voice-image-video-studio'
import { VoiceAudioPlayerModal } from './voice-audio-player-modal'
import {
  MoreActionsSheet,
  TtsSettingsSheet,
  ExpressionGuideSheet,
  VoicePickerSheet,
} from './voice-sheets'
import { AuthModal, AuthGatePanel, LogoutModal, type ModalDeveloper } from './auth-modals'

type WorkspaceSection =
  | 'home'
  | 'voices'
  | 'tts'
  | 'clone-picker'
  | 'clone'
  | 'voice-design'
  | 'sfx'
  | 'stem'
  | 'stt'
  | 'audiobooks'
  | 'image-video'
  | 'library'
  | 'history'
  | 'billing'

const PROMO_SLIDES = [
  {
    id: 's3-pro',
    title: 'Pictura Voice S3 Pro is live',
    subtitle: 'Expressive speech with emotion tags, whispers and cloning.',
    cta: 'Try now',
    image: '/images/album-palm-wine.jpg',
    focus: '50% 45%',
    target: 'tts' as WorkspaceSection,
  },
  {
    id: 'narrators',
    title: 'Find your next narrator',
    subtitle: 'Preview voices from across the continent and cast your story.',
    cta: 'Explore voices',
    image: '/images/album-lagos-sunset.jpg',
    focus: '50% 60%',
    target: 'voices' as WorkspaceSection,
  },
  {
    id: 'voice-api',
    title: 'The Voice API, upgraded',
    subtitle: 'Stream S3 Pro speech into your own product in a few lines.',
    cta: 'Read the docs',
    image: '/images/african/lagos-runner.jpg',
    focus: '50% 35%',
    href: '/docs',
  },
]

const STARTER_SAMPLE_HISTORY: StudioGenerationItem[] = [
  {
    id: 'starter-1',
    type: 'tts',
    source: 'studio',
    text: "[soft] [breathy] I knew you'd come back. [pause] [whisper] I always know. [long pause] [sad] You think you left quietly— [emphasis] you didn't.",
    voiceId: CURATED_VOICE_PERSONAS[0].id,
    voiceName: CURATED_VOICE_PERSONAS[0].name,
    voiceAvatar: CURATED_VOICE_PERSONAS[0].avatar,
    model: 'S3 Pro',
    format: 'wav',
    provider: 'pictura-voice',
    createdAt: 'Studio Sample',
    timestamp: Date.UTC(2026, 11, 8, 13, 24),
    savedToAssets: false,
  },
]

function SubtleWaveLines({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 90"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      <path d="M0 55 C55 20, 120 82, 220 26" stroke="#C87941" strokeOpacity="0.18" strokeWidth="1.2" />
      <path d="M0 63 C60 28, 128 86, 220 35" stroke="#C87941" strokeOpacity="0.14" strokeWidth="1.1" />
      <path d="M0 71 C65 36, 136 90, 220 44" stroke="#8C7E71" strokeOpacity="0.15" strokeWidth="1" />
      <path d="M0 47 C50 12, 112 76, 220 18" stroke="#8C7E71" strokeOpacity="0.12" strokeWidth="1" />
    </svg>
  )
}

export function VoiceWorkspace() {
  const [section, setSection] = useState<WorkspaceSection>('home')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [moreToolsOpen, setMoreToolsOpen] = useState(false)
  const [moreFlyoutTop, setMoreFlyoutTop] = useState<number | null>(null)
  const [workspaceMode, setWorkspaceMode] = useState<'creative' | 'api'>('creative')
  const [carouselIdx, setCarouselIdx] = useState(0)
  const [audiobooksHubSignal, setAudiobooksHubSignal] = useState(0)
  const [cloneDrafts, setCloneDrafts] = useState<CloneDraft[]>([])
  const [activeCloneDraft, setActiveCloneDraft] = useState<CloneDraft | null>(null)

  // Voices & Audio state
  const [voices, setVoices] = useState<VoicePersona[]>(CURATED_VOICE_PERSONAS)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(CURATED_VOICE_PERSONAS[0].id)
  const [secondaryVoiceId, setSecondaryVoiceId] = useState<string | null>(null)
  const [fishConfigured, setFishConfigured] = useState<boolean | null>(null)
  const [history, setHistory] = useState<StudioGenerationItem[]>(STARTER_SAMPLE_HISTORY)
  const [storyProjects, setStoryProjects] = useState<AfricanStoryTemplate[]>([])
  const [activeStoryTitle, setActiveStoryTitle] = useState<string | null>(null)
  const geoPricing = useGeoPricing()

  // TTS Workbench Settings state (synced with TtsSettingsSheet)
  const [ttsModel, setTtsModel] = useState<FishTtsModel>('s3-pro')
  const [ttsFormat, setTtsFormat] = useState<FishAudioFormat>('mp3')
  const [ttsSpeed, setTtsSpeed] = useState<number>(1.0)
  const [ttsVolume, setTtsVolume] = useState<number>(0)
  const [editorInitialText, setEditorInitialText] = useState<string | undefined>(undefined)
  const [recreateSignal, setRecreateSignal] = useState<{
    id: string
    text: string
    voiceId?: string
  } | null>(null)

  // Voices filtering & audition
  const [searchQuery, setSearchQuery] = useState('')
  const [languageFilter, setLanguageFilter] = useState('all')
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null)
  const auditionAudioRef = useRef<HTMLAudioElement | null>(null)

  // Sheets & Modals state
  const [playerOpen, setPlayerOpen] = useState(false)
  const [playerActiveId, setPlayerActiveId] = useState<string | null>(null)
  const [moreActionsItem, setMoreActionsItem] = useState<StudioGenerationItem | null>(null)
  const [settingsSheetOpen, setSettingsSheetOpen] = useState(false)
  const [settingsSheetTab, setSettingsSheetTab] = useState<'settings' | 'history'>('settings')
  const [guideSheetOpen, setGuideSheetOpen] = useState(false)
  const [voicePickerTarget, setVoicePickerTarget] = useState<'primary' | 'secondary' | null>(null)

  // Auth & Account UI state
  const [developer, setDeveloper] = useState<ModalDeveloper | null>(null)
  const [sessionChecked, setSessionChecked] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalSubtitle, setAuthModalSubtitle] = useState('Log in to access Pictura Voice Studio')
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  // Language dropdown
  const [uiLang, setUiLang] = useState('en')
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const langMenuRef = useRef<HTMLDivElement | null>(null)
  const accountMenuRef = useRef<HTMLDivElement | null>(null)

  // Billing view state
  const [billingScope, setBillingScope] = useState<'individual' | 'team'>('individual')
  const [billedAnnually, setBilledAnnually] = useState(true)
  const [billingManageOpen, setBillingManageOpen] = useState(false)
  const [billingInfoOpen, setBillingInfoOpen] = useState(false)
  const billingManageRef = useRef<HTMLDivElement | null>(null)

  // Instant-clone drafts live on this device only.
  useEffect(() => {
    setCloneDrafts(parseCloneDrafts(localStorage.getItem(CLONE_DRAFTS_STORAGE_KEY)))
  }, [])
  const persistCloneDrafts = (update: (drafts: CloneDraft[]) => CloneDraft[]) => {
    setCloneDrafts((current) => {
      const next = update(current)
      try { localStorage.setItem(CLONE_DRAFTS_STORAGE_KEY, JSON.stringify(next)) } catch { /* storage full or blocked */ }
      return next
    })
  }

  const getSessionHeaders = (): Record<string, string> => {
    if (typeof window === 'undefined') return {}
    const token = localStorage.getItem('pictura_session')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const tab = params.get('tab')
      if (
        tab === 'tts' ||
        tab === 'clone' ||
        tab === 'stt' ||
        tab === 'voices' ||
        tab === 'billing' ||
        tab === 'sfx' ||
        tab === 'stem' ||
        tab === 'audiobooks' ||
        tab === 'image-video' ||
        tab === 'history'
      ) {
        setSection(tab)
      }
    }

    let active = true
    fetch('/api/developers/auth/session', {
      credentials: 'include',
      headers: getSessionHeaders(),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return
        if (data?.authenticated && data?.developer) {
          setDeveloper(data.developer)
        } else {
          setDeveloper(null)
        }
      })
      .catch(() => {
        if (active) setDeveloper(null)
      })
      .finally(() => {
        if (active) setSessionChecked(true)
      })

    return () => {
      active = false
      auditionAudioRef.current?.pause()
    }
  }, [])

  // Fetch live Fish Audio voice models ONLY once the developer session is authenticated
  useEffect(() => {
    if (!developer) return
    let active = true
    fetch('/api/voice/models', {
      credentials: 'include',
      headers: getSessionHeaders(),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return
        if (typeof data?.configured === 'boolean') setFishConfigured(data.configured)
        if (Array.isArray(data?.voices) && data.voices.length > 0) {
          setVoices(data.voices)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [developer])

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false)
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false)
      }
      if (billingManageRef.current && !billingManageRef.current.contains(e.target as Node)) {
        setBillingManageOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutsideClick)
    return () => document.removeEventListener('mousedown', onOutsideClick)
  }, [])

  const openAuthPopup = (subtitle = 'Log in to enjoy unlimited voice') => {
    setAuthModalSubtitle(subtitle)
    setAuthModalOpen(true)
  }

  const handleConfirmLogout = async () => {
    setLoggingOut(true)
    try {
      await fetch('/api/developers/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: getSessionHeaders(),
      })
    } finally {
      localStorage.removeItem('pictura_session')
      localStorage.removeItem('pictura_developer')
      setDeveloper(null)
      setLoggingOut(false)
      setLogoutModalOpen(false)
      setAccountMenuOpen(false)
      toast.success('Signed out of Pictura')
    }
  }

  const handleAuditionVoice = async (persona: VoicePersona) => {
    setSelectedVoiceId(persona.id)

    if (!developer) {
      openAuthPopup(`Log in to preview ${persona.name}'s studio voice`)
      return
    }

    if (playingVoiceId === persona.id) {
      auditionAudioRef.current?.pause()
      setPlayingVoiceId(null)
      return
    }

    setPlayingVoiceId(persona.id)
    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...getSessionHeaders(),
        },
        body: JSON.stringify({
          text: persona.sampleScript,
          referenceId: persona.referenceId,
          model: 's3-pro',
          format: 'mp3',
        }),
      })

      if (res.status === 401) {
        setDeveloper(null)
        setPlayingVoiceId(null)
        openAuthPopup(`Log in to preview ${persona.name}'s studio voice`)
        return
      }

      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const audio = new Audio(url)
        auditionAudioRef.current = audio
        audio.onended = () => {
          setPlayingVoiceId(null)
          URL.revokeObjectURL(url)
        }
        audio.onerror = () => setPlayingVoiceId(null)
        await audio.play()
        return
      }

      const err = await res.json().catch(() => ({}))
      toast.error(err?.error || 'Could not play voice preview right now.')
      setPlayingVoiceId(null)
    } catch {
      toast.error('Network error while auditioning voice.')
      setPlayingVoiceId(null)
    }
  }

  const handleOpenPlayer = (item?: StudioGenerationItem) => {
    const target = item || history[0]
    if (!target) {
      toast.info('Generate an audio clip first to open the studio player')
      return
    }
    setPlayerActiveId(target.id)
    setPlayerOpen(true)
  }

  const handleToggleSaveAsset = (item: StudioGenerationItem) => {
    setHistory((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, savedToAssets: !x.savedToAssets } : x))
    )
    toast.success(item.savedToAssets ? 'Removed from Asset Library' : 'Saved to Asset Library')
  }

  const handleDownloadItem = async (item: StudioGenerationItem) => {
    let url = item.audioUrl
    let revokeAfter = false
    if (!url) {
      toast.info('Synthesizing studio audio for download...')
      try {
        const matched = voices.find((v) => v.id === item.voiceId)
        const res = await fetch('/api/voice/tts', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...getSessionHeaders(),
          },
          body: JSON.stringify({
            text: item.text,
            referenceId: matched?.referenceId,
            model: 's3-pro',
            format: 'mp3',
          }),
        })
        if (!res.ok) {
          const err = await res.json().catch(() => ({}))
          toast.error(err?.error || 'Unable to generate audio clip for download.')
          return
        }
        const blob = await res.blob()
        url = URL.createObjectURL(blob)
        revokeAfter = true
      } catch {
        toast.error('Network error while downloading audio clip.')
        return
      }
    }
    const a = document.createElement('a')
    a.href = url
    a.download = `pictura-${item.id}.${item.audioUrl ? item.format : 'mp3'}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    if (revokeAfter) setTimeout(() => URL.revokeObjectURL(url!), 1500)
    toast.success('Downloading studio audio')
  }

  const handleShareItem = async (item: StudioGenerationItem) => {
    const text = `${item.voiceName}: ${item.text.slice(0, 120)}`
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'Pictura Voice Generation', text, url: window.location.href })
        return
      } catch {
        // Fallback
      }
    }
    navigator.clipboard?.writeText(text).catch(() => {})
    toast.success('Copied shareable summary')
  }

  const handleEditItem = (item: StudioGenerationItem) => {
    if (item.voiceId) setSelectedVoiceId(item.voiceId)
    setEditorInitialText(item.text)
    setSection('tts')
    toast.success('Loaded into Text to Speech editor')
  }

  const handleRecreateItem = (item: StudioGenerationItem) => {
    if (item.voiceId) setSelectedVoiceId(item.voiceId)
    setSection('tts')
    setRecreateSignal({ id: `rec-${Date.now()}`, text: item.text, voiceId: item.voiceId })
  }

  const handleDeleteItem = (item: StudioGenerationItem) => {
    setHistory((prev) => prev.filter((x) => x.id !== item.id))
    toast.success('Removed from Generation History')
  }

  const filteredVoices = voices.filter((v) => {
    const matchesQuery =
      !searchQuery.trim() ||
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.traits.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
    const matchesLang = languageFilter === 'all' || v.language === languageFilter
    return matchesQuery && matchesLang
  })

  // The More flyout is anchored to whichever rail instance opened it (desktop aside or drawer).
  const toggleMoreTools = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (moreToolsOpen) {
      setMoreToolsOpen(false)
      return
    }
    const trigger = event.currentTarget
    const root = trigger.closest('.voice-sidebar')
    if (!root) return
    const triggerBox = trigger.getBoundingClientRect()
    const rootBox = root.getBoundingClientRect()
    // Beside the rail on desktop; under the row inside the mobile drawer, as in the reference.
    setMoreFlyoutTop(trigger.closest('aside')
      ? triggerBox.top - rootBox.top
      : triggerBox.bottom - rootBox.top + 8)
    setMoreToolsOpen(true)
  }

  useEffect(() => {
    if (!moreToolsOpen) return
    const close = (event: Event) => {
      const target = event.target as Element | null
      if (target?.closest?.('.voice-more-flyout, [aria-haspopup="menu"][aria-label="More tools"]')) return
      setMoreToolsOpen(false)
    }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMoreToolsOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('scroll', close, true)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('scroll', close, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [moreToolsOpen])

  useEffect(() => { if (!mobileDrawerOpen) setMoreToolsOpen(false) }, [mobileDrawerOpen])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeMobileDrawer = () => { if (desktop.matches) setMobileDrawerOpen(false) }
    desktop.addEventListener('change', closeMobileDrawer)
    return () => desktop.removeEventListener('change', closeMobileDrawer)
  }, [])

  // The highlight carousel advances on its own on Home, unless motion is reduced.
  useEffect(() => {
    if (section !== 'home') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setCarouselIdx((idx) => (idx + 1) % PROMO_SLIDES.length), 7000)
    return () => window.clearInterval(timer)
  }, [section, carouselIdx])

  const navigateSection = (next: WorkspaceSection) => {
    if (next === 'audiobooks') setAudiobooksHubSignal((n) => n + 1)
    setSection(next)
    setMobileDrawerOpen(false)
  }

  const pageTitleMap: Record<WorkspaceSection, string> = {
    home: 'Home',
    voices: 'Voices',
    tts: 'Text to Speech',
    'clone-picker': 'Create Voice',
    clone: 'Instant Voice Clone',
    'voice-design': 'Voice Design',
    sfx: 'Sound Effects',
    stem: 'Stem Splitter',
    stt: 'Speech to Text',
    audiobooks: activeStoryTitle || 'Audiobooks',
    'image-video': 'Image & Video',
    library: 'Asset Library',
    history: 'Generation History',
    billing: 'Billing',
  }

  const selectedVoice = voices.find((v) => v.id === selectedVoiceId) || voices[0]
  const secondaryVoice = secondaryVoiceId ? voices.find((v) => v.id === secondaryVoiceId) || null : null
  const activeSlide = PROMO_SLIDES[carouselIdx] || PROMO_SLIDES[0]

  const renderSidebarContent = (moreToolsId: string) => (
    <div className="voice-sidebar relative flex h-full flex-col bg-card">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-border">
        <Link href="/" prefetch={false} className="flex items-center gap-2">
          <StudioLogo />
        </Link>
        <button
          type="button"
          onClick={() => {
            if (mobileDrawerOpen) setMobileDrawerOpen(false)
            else setSidebarOpen((prev) => !prev)
          }}
          aria-label="Toggle sidebar"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <PanelLeft className="h-4 w-4 hidden lg:block" />
          <X className="h-4 w-4 lg:hidden" />
        </button>
      </div>

      {/* The studio switcher keeps the current workspace explicit. */}
      <details className="voice-mode-switcher mx-3 mt-4 relative">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 text-sm font-medium">
          <span className="flex items-center gap-3"><CreativeWorkspaceIcon className="h-5 w-5 text-foreground" />Creative</span>
          <ChevronsUpDownIcon className="h-4 w-4 text-muted-foreground" />
        </summary>
        <div className="absolute inset-x-0 top-full z-40 mt-2 rounded-2xl border border-border bg-card p-2">
          <button type="button" onClick={(event) => {
            setWorkspaceMode('creative')
            event.currentTarget.closest('details')?.removeAttribute('open')
          }} className="w-full rounded-xl bg-secondary px-3 text-left text-sm">Creative studio</button>
          <Link href="/developers/dashboard" prefetch={false} className="flex items-center rounded-xl px-3 text-sm hover:bg-secondary">Developer platform</Link>
        </div>
      </details>

      {/* Sidebar Nav Links — Mirrors Reference Screenshot 5 cleanly */}
      <nav aria-label="Studio sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div className="space-y-1">
          <button
            type="button"
            aria-current={section === 'home' ? 'page' : undefined}
            onClick={() => navigateSection('home')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'home'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <Home className="h-4 w-4 shrink-0" />
            <span>Home</span>
          </button>
        </div>

        {/* VOICES GROUP */}
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-muted-foreground mb-1.5">Voices</p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-current={section === 'voices' ? 'page' : undefined}
              onClick={() => navigateSection('voices')}
              className={`flex-1 flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                section === 'voices'
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
              }`}
            >
              <VoicesIcon className="h-4 w-4 shrink-0" />
              <span>Voices</span>
            </button>
            <button
              type="button"
              onClick={() => navigateSection('clone-picker')}
              aria-label="Create new voice"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => navigateSection('clone-picker')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'clone-picker' || section === 'clone' || section === 'voice-design'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <CreateVoiceIcon className="h-4 w-4 shrink-0" />
            <span>Create Voice</span>
          </button>
        </div>

        {/* PRODUCTS GROUP */}
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-muted-foreground mb-1.5">Products</p>
          <button
            type="button"
            aria-current={section === 'audiobooks' ? 'page' : undefined}
            onClick={() => navigateSection('audiobooks')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'audiobooks'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <AudiobookIcon className="h-4 w-4 shrink-0" />
            <span>Audiobooks</span>
          </button>
          <button
            type="button"
            aria-current={section === 'tts' ? 'page' : undefined}
            onClick={() => navigateSection('tts')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'tts'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <TextToSpeechIcon className="h-4 w-4 shrink-0" />
            <span>Text to Speech</span>
          </button>
          <button
            type="button"
            aria-current={section === 'image-video' ? 'page' : undefined}
            onClick={() => navigateSection('image-video')}
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'image-video'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <span className="flex items-center gap-3">
              <ImageVideoIcon className="h-4 w-4 shrink-0" />
              <span>Image &amp; Video</span>
            </span>
            <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
              New
            </span>
          </button>
          <button type="button" onClick={toggleMoreTools}
            aria-label="More tools" aria-haspopup="menu"
            aria-expanded={moreToolsOpen} aria-controls={moreToolsId}
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              moreToolsOpen || section === 'sfx' || section === 'stem' || section === 'stt'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}>
            <span className="flex items-center gap-3"><MoreHorizontal className="h-4 w-4" />More</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* PLATFORM GROUP */}
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-muted-foreground mb-1.5">Platform</p>
          <button
            type="button"
            aria-current={section === 'library' ? 'page' : undefined}
            onClick={() => navigateSection('library')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'library'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <FolderOpen className="h-4 w-4 shrink-0" />
            <span>Asset Library</span>
          </button>
          <button
            type="button"
            aria-current={section === 'history' ? 'page' : undefined}
            onClick={() => navigateSection('history')}
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'history'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <span className="flex items-center gap-3">
              <History className="h-4 w-4 shrink-0" />
              <span>Generation History</span>
            </span>
            {history.length > 0 && (
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {history.length}
              </span>
            )}
          </button>
          <button
            type="button"
            aria-current={section === 'billing' ? 'page' : undefined}
            onClick={() => navigateSection('billing')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'billing'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <CreditCard className="h-4 w-4 shrink-0" />
            <span>Billing</span>
          </button>
          <Link
            href="/docs"
            prefetch={false}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors"
          >
            <KeyRound className="h-4 w-4 shrink-0" />
            <span>Voice API Docs</span>
          </Link>
        </div>
      </nav>

      {/* More tools flyout: a flat card beside the rail (desktop) or under the row (drawer). */}
      {moreToolsOpen && moreFlyoutTop !== null && (
        <div id={moreToolsId} role="menu" aria-label="More tools"
          style={{ top: moreFlyoutTop }}
          className="voice-more-flyout absolute z-50 rounded-2xl border border-border bg-card p-1.5">
          {([
            { id: 'sfx', label: 'Sound Effects', Icon: SoundEffectsIcon },
            { id: 'stem', label: 'Stem Splitter', Icon: StemSplitterIcon },
            { id: 'stt', label: 'Speech to Text', Icon: SpeechToTextIcon },
          ] as const).map(({ id, label, Icon }) => (
            <button key={id} type="button" role="menuitem"
              aria-current={section === id ? 'page' : undefined}
              onClick={() => { setMoreToolsOpen(false); navigateSection(id) }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-left transition-colors ${
                section === id ? 'bg-secondary text-primary' : 'text-foreground hover:bg-secondary'
              }`}>
              <Icon className="h-[19px] w-[19px] shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Bottom Sticky CTA (Signed in -> API & Billing, Signed out -> Log in / Sign up) */}
      <div className="border-t border-border p-3">
        <button
          type="button"
          onClick={() => {
            if (developer) {
              navigateSection('billing')
            } else {
              openAuthPopup('Log in to save custom voices and access API billing')
            }
          }}
          className="w-full h-10 rounded-full border border-border bg-secondary text-foreground text-xs font-semibold tracking-wide hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors flex items-center justify-center gap-2"
        >
          <Rocket className="h-3.5 w-3.5" />
          <span>{developer ? 'Billing & Usage' : 'Log in / Sign up'}</span>
        </button>
      </div>
    </div>
  )

  // Strict Authentication Gate: never render the studio workspace before verifying an active login session
  if (!sessionChecked) {
    return <VoiceRouteLoader label="Opening your voice studio" />
  }

  if (!developer) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <Navbar />

        <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 pt-24 pb-10 sm:pt-28 sm:pb-14">
          <AuthGatePanel
            onAuthenticated={(dev) => setDeveloper(dev)}
            subtitle="Sign in to unlock Pictura Voice S3 Pro, African Audiobooks, Story Studio, Image & Video, and Billing"
          />
        </main>
      </div>
    )
  }

  return (
    <div className="voice-studio min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      {sidebarOpen && (
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {renderSidebarContent('desktop-voice-more-tools')}
        </aside>
      )}

      {/* Mobile Sidebar Drawer */}
      <VoiceSheet open={mobileDrawerOpen} onClose={() => setMobileDrawerOpen(false)}
        side="left" title="Workspace navigation">
        {renderSidebarContent('mobile-voice-more-tools')}
      </VoiceSheet>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top App Bar */}
        <header className="voice-topbar sticky top-0 z-30 h-14 sm:h-16 border-b border-border bg-background px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  setSidebarOpen((prev) => !prev)
                } else {
                  setMobileDrawerOpen(true)
                }
              }}
              aria-label="Open workspace navigation"
              className={`flex h-9 w-9 items-center justify-center rounded-xl text-foreground hover:bg-secondary transition-colors ${
                sidebarOpen ? 'lg:hidden' : ''
              }`}
            >
              <PanelLeft className="h-5 w-5" />
            </button>
            {!sidebarOpen && (
              <Link href="/" prefetch={false} className="hidden lg:inline-flex items-center pr-1" aria-label="Pictura home">
                <StudioLogo />
              </Link>
            )}
            <h1 title={pageTitleMap[section]} className="text-base sm:text-lg font-semibold tracking-tight text-foreground truncate">
              {pageTitleMap[section]}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Audio Player Button (Circular waveform icon matching Screenshot 1 top bar) */}
            <button
              type="button"
              onClick={() => handleOpenPlayer()}
              aria-label="Open focused audio player"
              className="voice-wave-button flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-primary/12 hover:text-primary transition-colors"
            >
              <PicturaWaveIcon className="h-5 w-5" />
            </button>

            {/* Voice Language Dropdown */}
            <div ref={langMenuRef} className="voice-language relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                aria-label="Select voice language"
                aria-expanded={langMenuOpen}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-secondary transition-colors"
              >
                <Languages className="h-[18px] w-[18px]" />
              </button>

              {langMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-border bg-card p-1.5 z-50">
                  <p className="px-3 py-1.5 text-xs font-medium text-muted-foreground border-b border-border mb-1">
                    Voice Language
                  </p>
                  <div className="max-h-64 overflow-y-auto space-y-0.5">
                    {VOICE_LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => {
                          setUiLang(l.code)
                          setLanguageFilter(l.code)
                          setLangMenuOpen(false)
                          toast.success(`Language set to ${l.label}`)
                        }}
                        className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors ${
                          uiLang === l.code
                            ? 'bg-secondary font-medium text-foreground'
                            : 'text-foreground/80 hover:bg-secondary/60'
                        }`}
                      >
                        <span>{l.label}</span>
                        {uiLang === l.code && <Check className="h-3.5 w-3.5 text-primary" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Auth Action: Signed-in Workspace Pill OR Login / Sign up */}
            {developer ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  aria-label="Open account menu"
                  aria-expanded={accountMenuOpen}
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className="voice-team-pill inline-flex h-10 items-center gap-2.5 rounded-full border border-border bg-card pl-4 pr-1 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  <span className="max-w-[120px] truncate text-sm">My Team</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-primary text-xs font-semibold text-primary-foreground shrink-0">
                    {(developer.name || developer.email || 'P').charAt(0).toUpperCase()}
                  </span>
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-card p-4 z-50 space-y-3.5">
                    <div className="rounded-xl border border-border bg-secondary/40 p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {developer.name || 'My Workspace'}
                        </p>
                        <span className="text-[10px] font-medium text-primary">Active</span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{developer.email}</p>
                    </div>

                    {typeof developer.credits === 'number' && (
                      <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-medium text-foreground">Account Balance</span>
                        <span className="font-mono tabular-nums text-muted-foreground">
                          {developer.credits.toLocaleString('en-US')}
                        </span>
                      </div>
                    )}

                    <div className="space-y-1 border-t border-border pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false)
                          navigateSection('billing')
                        }}
                        className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
                      >
                        <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Billing &amp; Usage</span>
                      </button>
                      <Link
                        href="/developers/dashboard"
                        prefetch={false}
                        className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Developer Dashboard</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false)
                          setLogoutModalOpen(true)
                        }}
                        className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#D94F3D] hover:bg-secondary transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Log out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthPopup('Log in to enjoy unlimited voice')}
                className="inline-flex h-9 items-center rounded-full bg-foreground px-3.5 sm:px-4 text-xs sm:text-sm font-semibold text-background hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                Login / Sign up
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main data-studio-screen={section} className="voice-canvas flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-7xl w-full mx-auto space-y-5">
          {/* HOME (refs 132149, 132156): tools, highlight carousel, Projects, Generation History. */}
          {section === 'home' && (
            <div className="voice-home">
              <div className="voice-home-tools">
                {[
                  { id: 'tts' as const, title: 'Text to Speech', body: 'Expressive speech with performance tags', Icon: TextToSpeechIcon },
                  { id: 'clone-picker' as const, title: 'Voice Cloning', body: 'Clone a voice from a short sample', Icon: CreateVoiceIcon },
                  { id: 'sfx' as const, title: 'Sound Effects', body: 'Describe a sound, hear it in seconds', Icon: SoundEffectsIcon },
                  { id: 'stem' as const, title: 'Stem Splitter', body: 'Separate vocals from the music', Icon: StemSplitterIcon },
                ].map(({ id, title, body, Icon }) => (
                  <button key={id} type="button" onClick={() => navigateSection(id)} className="voice-tool-card">
                    <span className="voice-tool-icon"><Icon className="h-6 w-6" /></span>
                    <span className="min-w-0">
                      <span className="voice-tool-title">{title}</span>
                      <span className="voice-tool-body">{body}</span>
                    </span>
                    <SubtleWaveLines className="voice-tool-lines" />
                  </button>
                ))}
                <button type="button" onClick={() => navigateSection('image-video')} className="voice-tool-card voice-tool-card--wide">
                  <span className="voice-tool-icon"><ImageVideoIcon className="h-6 w-6" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="voice-tool-title">Image &amp; Video <span className="voice-new-badge">New</span></span>
                    <span className="voice-tool-body">Generate and sync visuals, videos and voiceovers with AI</span>
                  </span>
                  <span className="voice-tool-thumbs" aria-hidden="true">
                    <img src="/images/african/lagos-runner.jpg" alt="" referrerPolicy="no-referrer" />
                    <img src="/images/african/zainab.jpg" alt="" referrerPolicy="no-referrer" />
                  </span>
                </button>
              </div>

              {/* Highlight carousel: flat panel, clean photo crop, pager dots. */}
              <section aria-roledescription="carousel" aria-label="Highlights" className="voice-promo">
                <div className="voice-promo-copy" aria-live="polite">
                  <h2 className="voice-promo-title">{activeSlide.title}</h2>
                  <p className="voice-promo-body">{activeSlide.subtitle}</p>
                  {'href' in activeSlide && activeSlide.href ? (
                    <Link href={activeSlide.href} prefetch={false} className="voice-ink-pill">
                      <span>{activeSlide.cta}</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <button type="button" className="voice-ink-pill"
                      onClick={() => 'target' in activeSlide && activeSlide.target && navigateSection(activeSlide.target)}>
                      <span>{activeSlide.cta}</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="voice-promo-media">
                  <img key={activeSlide.id} src={activeSlide.image} alt="" referrerPolicy="no-referrer"
                    style={{ objectPosition: activeSlide.focus }} />
                  <div className="voice-promo-dots">
                    {PROMO_SLIDES.map((slide, idx) => (
                      <button key={slide.id} type="button" onClick={() => setCarouselIdx(idx)}
                        aria-label={`Show highlight ${idx + 1} of ${PROMO_SLIDES.length}`}
                        aria-current={carouselIdx === idx ? 'true' : undefined}>
                        <span aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <section className="voice-home-section">
                <div className="voice-home-heading">
                  <h2>Projects</h2>
                  {storyProjects.length > 0 && (
                    <button type="button" onClick={() => navigateSection('audiobooks')} className="voice-more-link">
                      <span>More</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {storyProjects.length === 0 ? (
                  <div className="voice-empty-stack">
                    <div className="voice-empty-card">
                      <WaveMarkIcon className="voice-empty-icon" />
                      <h3>Start your audio creation journey</h3>
                      <p>Audiobooks combines text, voices and sound effects on a multi-speaker timeline.</p>
                      <button type="button" onClick={() => navigateSection('audiobooks')} className="voice-ink-pill voice-ink-pill--lg">
                        <Plus className="h-5 w-5" />
                        <span>Create a new project</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {storyProjects.map((proj) => (
                      <button key={proj.id} type="button" onClick={() => navigateSection('audiobooks')} className="voice-project-card">
                        <span className="voice-tool-title truncate">{proj.title}</span>
                        <span className="voice-tool-body">
                          {proj.chapters.length} {proj.chapters.length === 1 ? 'chapter' : 'chapters'} · Updated {proj.updatedAt || 'just now'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              <section className="voice-home-section">
                <div className="voice-home-heading">
                  <h2>Generation History</h2>
                  <button type="button" onClick={() => navigateSection('history')} className="voice-more-link">
                    <span>More</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                {history.length === 0 ? (
                  <p className="voice-home-empty">Your generations will appear here.</p>
                ) : (
                  <ul className="voice-history-rows">
                    {history.slice(0, 4).map((item) => (
                      <li key={item.id}>
                        <button type="button" onClick={() => handleOpenPlayer(item)} className="voice-history-row"
                          aria-label={`Play ${item.voiceName}: ${item.text}`}>
                          <span className="voice-history-row-meta">
                            {item.voiceAvatar ? (
                              <img src={item.voiceAvatar} alt="" referrerPolicy="no-referrer" />
                            ) : (
                              <span className="voice-history-row-fallback"><AudioLines className="h-3.5 w-3.5" /></span>
                            )}
                            <span className="voice-history-row-name">{item.voiceName}</span>
                            <span className="voice-history-row-time">{formatShortTimestamp(item.timestamp)}</span>
                          </span>
                          <span className="voice-history-row-text">{item.text}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {/* VOICES DIRECTORY VIEW */}
          {section === 'voices' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search studio voices by name, role, or style..."
                    className="w-full h-11 rounded-full border border-border bg-card pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="relative flex items-center">
                  <Languages className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
                  <select
                    aria-label="Filter voices by language"
                    value={languageFilter}
                    onChange={(e) => setLanguageFilter(e.target.value)}
                    className="h-11 appearance-none rounded-full border border-border bg-card pl-10 pr-9 text-sm font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="all">All languages</option>
                    {VOICE_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-muted-foreground" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredVoices.map((voice) => {
                  const isSelected = voice.id === selectedVoiceId
                  const playing = playingVoiceId === voice.id
                  return (
                    <div
                      key={voice.id}
                      className={`rounded-[22px] border bg-card overflow-hidden transition-colors ${
                        isSelected ? 'border-primary' : 'border-border'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary">
                        <img
                          src={voice.avatar}
                          alt={voice.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                        <button
                          type="button"
                          onClick={() => handleAuditionVoice(voice)}
                          aria-label={playing ? `Pause ${voice.name}` : `Preview ${voice.name}`}
                          className="absolute right-3 bottom-3 flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background hover:bg-primary transition-colors"
                        >
                          {playing ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>
                      <div className="p-4 space-y-3">
                        <div>
                          <h3 className="text-base font-semibold text-foreground">{voice.name}</h3>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {voice.role} · {voice.accent}
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground">{voice.traits.join(' · ')}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVoiceId(voice.id)
                            setSection('tts')
                          }}
                          className="w-full h-9 rounded-full bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-opacity"
                        >
                          Use in Text to Speech
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* CREATE VOICE METHOD PICKER (Screenshot 2) */}
          {section === 'clone-picker' && (
            <VoiceMethodPicker
              onSelectInstantClone={() => { setActiveCloneDraft(null); setSection('clone') }}
              onSelectVoiceLibrary={() => setSection('voices')}
              clonedCount={voices.filter((v) => v.source === 'cloned').length}
              libraryCount={voices.length}
              drafts={cloneDrafts}
              onContinueDraft={(draft) => { setActiveCloneDraft(draft); setSection('clone') }}
              onDeleteDraft={(draft) => {
                persistCloneDrafts((drafts) => drafts.filter((d) => d.id !== draft.id))
                toast.success('Draft deleted')
              }}
            />
          )}

          {/* VOICE DESIGN STUDIO */}
          {section === 'voice-design' && (
            <VoiceDesignStudio
              onVoiceDesigned={(designed) => {
                setVoices((prev) => [designed, ...prev])
                setSelectedVoiceId(designed.id)
                setSection('tts')
              }}
              onBack={() => setSection('clone-picker')}
            />
          )}

          {/* SOUND EFFECTS STUDIO */}
          {section === 'sfx' && (
            <SoundEffectsStudio
              onGenerated={(item) => setHistory((prev) => [item, ...prev])}
              onOpenPlayer={(item) => handleOpenPlayer(item)}
            />
          )}

          {/* STEM SPLITTER STUDIO */}
          {section === 'stem' && (
            <StemSplitterStudio
              onStemSaved={(item) => setHistory((prev) => [item, ...prev])}
            />
          )}

          {/* AUDIOBOOKS HUB & STORY STUDIO EDITOR (Screenshots 3 & 4) */}
          {section === 'audiobooks' && (
            <VoiceAudiobooksStudio
              voices={voices}
              userProjects={storyProjects}
              onUpdateProjects={setStoryProjects}
              onActiveProjectTitleChange={setActiveStoryTitle}
              onGenerationSaved={(item) => setHistory((prev) => [item, ...prev])}
              onSessionExpired={() => setDeveloper(null)}
              hubSignal={audiobooksHubSignal}
            />
          )}

          {/* IMAGE & VIDEO WORKSPACE (Screenshot 2) */}
          {section === 'image-video' && <VoiceImageVideoStudio audioHistory={history} />}

          {/* WORKBENCH VIEWS (TTS, INSTANT CLONE, STT) */}
          {(section === 'tts' || section === 'clone' || section === 'stt') && (
            <VoiceWorkbench
              voices={voices}
              selectedVoiceId={selectedVoiceId}
              secondaryVoiceId={secondaryVoiceId}
              onSelectVoice={setSelectedVoiceId}
              onVoiceCloned={(newVoice) => setVoices((prev) => [newVoice, ...prev])}
              onAudioGenerated={(item) => setHistory((prev) => [item, ...prev])}
              activeTab={section as VoiceWorkbenchTab}
              onTabChange={(nextTab) => setSection(nextTab)}
              fishConfigured={fishConfigured}
              initialText={editorInitialText}
              model={ttsModel}
              format={ttsFormat}
              speed={ttsSpeed}
              volume={ttsVolume}
              onOpenSettings={(tab = 'settings') => {
                setSettingsSheetTab(tab)
                setSettingsSheetOpen(true)
              }}
              onOpenVoicePicker={() => setVoicePickerTarget('primary')}
              onOpenExpressionGuide={() => setGuideSheetOpen(true)}
              recreateSignal={recreateSignal}
              isAuthenticated={Boolean(developer)}
              cloneDraft={activeCloneDraft}
              onSaveCloneDraft={(draft) => persistCloneDrafts((drafts) => upsertCloneDraft(drafts, draft))}
              onCloneDraftDone={(draftId) => {
                persistCloneDrafts((drafts) => drafts.filter((d) => d.id !== draftId))
                setActiveCloneDraft(null)
              }}
              onRequireAuth={() =>
                openAuthPopup('Log in to synthesize, clone, and transcribe studio audio')
              }
            />
          )}

          {/* GENERATION HISTORY & ASSET LIBRARY VIEWS (Screenshot 6) */}
          {(section === 'library' || section === 'history') && (
            <GenerationHistoryView
              mode={section}
              items={history}
              onOpenPlayer={(item) => handleOpenPlayer(item)}
              onOpenMore={(item) => setMoreActionsItem(item)}
              onNavigateTts={() => navigateSection('tts')}
            />
          )}

          {/* BILLING VIEW — Wide Pictura warm light theme with automatic geo currency */}
          {section === 'billing' && (
            <div className="voice-billing space-y-6 w-full pb-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                  {developer ? developer.name || 'My Team' : 'Plans & Billing'}
                </h2>
              </div>

              {/* Account Plan & Real Balance Cards — Side-by-side on desktop, strictly visible ONLY when logged in */}
              {developer ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="voice-surface rounded-[24px] bg-card text-foreground p-5 sm:p-6 flex flex-col justify-between gap-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-base font-semibold text-foreground">Your account</p>
                      <Link
                        href="/developers/dashboard?tab=billing"
                        prefetch={false}
                        className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:bg-primary hover:text-primary-foreground transition-colors whitespace-nowrap"
                      >
                        Upgrade
                      </Link>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                          Pictura
                        </span>
                        <span className="text-sm text-muted-foreground">Voice Studio</span>
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        View your active plan, usage and payment options in your billing dashboard.
                      </p>
                    </div>
                  </div>

                  <div className="voice-balance voice-surface rounded-[24px] p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <p className="text-base font-semibold text-foreground">Balance</p>
                        <button
                          type="button"
                          onClick={() => setBillingInfoOpen((prev) => !prev)}
                          aria-label="How credit balance works"
                          className="text-muted-foreground hover:text-primary transition-colors"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </div>
                      <Link
                        href="/developers/dashboard?tab=billing"
                        prefetch={false}
                        className="inline-flex h-9 items-center rounded-full border border-border bg-secondary px-4 text-xs sm:text-sm font-medium text-foreground hover:border-primary transition-colors whitespace-nowrap"
                      >
                        Buy more credits
                      </Link>
                    </div>

                    {billingInfoOpen && (
                      <p className="rounded-xl border border-border bg-secondary/60 px-3.5 py-2.5 text-xs text-muted-foreground">
                        Credits cover Pictura 1.0, Pictura 1.5 Turbo, and Pictura Voice S3 Pro API generations in your local currency ({geoPricing.country.currency}).
                      </p>
                    )}

                    <div className="flex items-baseline gap-2.5">
                      <span className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-foreground">
                        {typeof developer.credits === 'number'
                          ? developer.credits.toLocaleString('en-US')
                          : '0'}
                      </span>
                      <span className="text-sm text-muted-foreground">Credits Remaining</span>
                    </div>

                    <p className="voice-balance-note text-xs leading-relaxed">
                      Available for your next generation. Manage usage and top-ups in Billing.
                      Local currency: {geoPricing.country.currency}.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-[24px] border border-border bg-card text-foreground p-5 sm:p-6 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-base font-semibold text-foreground">
                      Sign in to view your plan &amp; balance
                    </p>
                    <button
                      type="button"
                      onClick={() => openAuthPopup('Log in to access your plan, usage, and invoices')}
                      className="inline-flex h-10 items-center justify-center rounded-full bg-foreground px-5 text-xs sm:text-sm font-semibold text-background hover:bg-primary hover:text-primary-foreground transition-colors"
                    >
                      Log in / Sign up
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Account balances and active subscriptions only appear once you sign in. Explore transparent plans below in your automatic local currency.
                  </p>
                </div>
              )}

              {/* Billing Controls Row: Scope Switcher + Annual Toggle + Auto Currency + Manage */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap items-center gap-4">
                  {/* Individual / Team & Enterprise Segmented Switcher */}
                  <div className="voice-billing-scope inline-flex rounded-full border border-border bg-secondary p-1">
                    <button
                      type="button"
                      onClick={() => setBillingScope('individual')}
                      className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                        billingScope === 'individual'
                          ? 'bg-card text-foreground font-semibold '
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Individual
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingScope('team')}
                      className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                        billingScope === 'team'
                          ? 'bg-card text-foreground font-semibold '
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Team &amp; Enterprise
                    </button>
                  </div>

                  {/* Billed Annually Switch + "3 months off" Terracotta Badge */}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={billedAnnually}
                      aria-label="Toggle annual billing"
                      onClick={() => setBilledAnnually((prev) => !prev)}
                      className={`voice-annual-toggle relative h-6 w-11 rounded-full transition-colors ${
                        billedAnnually ? 'bg-foreground' : 'bg-secondary border border-border'
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-card transition-transform ${
                          billedAnnually ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    <span className="text-sm font-medium text-foreground">Billed Annually</span>
                    <span className="rounded-full bg-primary/12 border border-primary/25 px-3 py-1 text-xs font-semibold text-primary">
                      3 months off
                    </span>
                  </div>
                </div>

                {/* Automatic Currency Read-Only Pill + Manage Dropdown */}
                <div className="flex items-center justify-between md:justify-end gap-3">
                  <span
                    title="Currency is automatically localized from your region"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs sm:text-sm font-medium text-foreground"
                  >
                    <span>
                      {geoPricing.country.currency} {geoPricing.country.symbol}
                    </span>
                    <span className="text-[11px] text-muted-foreground">· Auto</span>
                  </span>

                  <div ref={billingManageRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setBillingManageOpen((prev) => !prev)}
                      aria-expanded={billingManageOpen}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs sm:text-sm font-medium text-foreground hover:border-primary transition-colors"
                    >
                      <span>Manage</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    </button>

                    {billingManageOpen && (
                      <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-border bg-card text-foreground p-1.5 z-30 space-y-1">
                        <Link
                          href="/developers/dashboard?tab=billing"
                          prefetch={false}
                          onClick={() => setBillingManageOpen(false)}
                          className="block w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary"
                        >
                          Payment Methods
                        </Link>
                        <Link
                          href="/developers/dashboard?tab=billing"
                          prefetch={false}
                          onClick={() => setBillingManageOpen(false)}
                          className="block w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary"
                        >
                          Invoices &amp; API Usage
                        </Link>
                        <Link
                          href="/pricing"
                          prefetch={false}
                          onClick={() => setBillingManageOpen(false)}
                          className="block w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary"
                        >
                          Full Model Rate Card
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Plan Cards Row (Plus / Pro / Team Studio / Enterprise — localized via automatic geoPricing) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                {(billingScope === 'individual'
                  ? [
                      {
                        name: 'Plus',
                        badge: 'Most Popular',
                        usdMonthly: billedAnnually ? 9 : 12,
                        desc: 'Ideal for African storytellers, podcasters, and daily voice & visual creators.',
                        features: [
                          'Full Pictura Voice S3 Pro & Story Studio',
                          'Instant Voice Cloning & Voice Design',
                          'Priority Pictura 1.5 Turbo & Avatars',
                        ],
                      },
                      {
                        name: 'Pro',
                        badge: 'Studio Power',
                        usdMonthly: billedAnnually ? 24 : 32,
                        desc: 'High-volume audiobook production, multi-track narration, and studio API throughput.',
                        features: [
                          'Unlimited Audiobooks chapters & WAV exports',
                          'High-concurrency Voice & Image API keys',
                          'Commercial broadcast rights included',
                        ],
                      },
                    ]
                  : [
                      {
                        name: 'Team Studio',
                        badge: 'Growing Studios',
                        usdMonthly: billedAnnually ? 49 : 65,
                        desc: 'Shared voice libraries, African Avatar rosters, and unified team billing.',
                        features: [
                          'Up to 10 creator seats & shared projects',
                          'Centralized usage analytics & invoices',
                          'Dedicated studio support channel',
                        ],
                      },
                      {
                        name: 'Enterprise',
                        badge: 'Custom SLA',
                        usdMonthly: billedAnnually ? 149 : 199,
                        desc: 'Custom voice model hosting, dedicated African edge nodes, and enterprise SLAs.',
                        features: [
                          'Dedicated capacity & custom concurrency',
                          'Private voice vault & RBAC permissions',
                          'Direct engineering onboarding',
                        ],
                      },
                    ]
                ).map((plan) => (
                  <div
                    key={plan.name}
                    className="rounded-[24px] border border-border bg-card text-foreground p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-primary/50 transition-colors"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xl font-semibold text-foreground">{plan.name}</h3>
                        <span className="rounded-full bg-primary/12 border border-primary/25 px-3 py-0.5 text-[11px] font-semibold text-primary">
                          {plan.badge}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-foreground">
                          {geoPricing.formatUsd(plan.usdMonthly)}
                        </span>
                        <span className="text-xs text-muted-foreground">/ month</span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{plan.desc}</p>
                      <ul className="space-y-2.5 pt-1">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-xs sm:text-sm text-foreground/85">
                            <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      href={`/developers/dashboard?tab=billing&plan=${encodeURIComponent(plan.name.toLowerCase().replace(/\s+/g, '-'))}`}
                      prefetch={false}
                      className="w-full h-11 rounded-full bg-foreground text-background text-sm font-semibold hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center"
                    >
                      Get {plan.name}
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Focused Obsidian Audio Player Modal (Screenshot 1) */}
      <VoiceAudioPlayerModal
        open={playerOpen}
        items={history}
        activeId={playerActiveId}
        onSelectId={(id) => setPlayerActiveId(id)}
        onClose={() => setPlayerOpen(false)}
        onToggleSaveAsset={handleToggleSaveAsset}
      />

      {/* More Actions Sheet (Screenshot 3) */}
      <MoreActionsSheet
        item={moreActionsItem}
        onClose={() => setMoreActionsItem(null)}
        onShare={handleShareItem}
        onEdit={handleEditItem}
        onRecreate={handleRecreateItem}
        onDownload={handleDownloadItem}
        onToggleSave={handleToggleSaveAsset}
        onDelete={handleDeleteItem}
      />

      {/* TTS Settings & History Sheet (Screenshot 4) */}
      <TtsSettingsSheet
        open={settingsSheetOpen}
        initialTab={settingsSheetTab}
        onClose={() => setSettingsSheetOpen(false)}
        selectedVoice={selectedVoice}
        secondaryVoice={secondaryVoice}
        onOpenVoicePicker={(target) => setVoicePickerTarget(target)}
        onRemoveSecondaryVoice={() => setSecondaryVoiceId(null)}
        model={ttsModel}
        onChangeModel={setTtsModel}
        format={ttsFormat}
        onChangeFormat={setTtsFormat}
        volume={ttsVolume}
        onChangeVolume={setTtsVolume}
        speed={ttsSpeed}
        onChangeSpeed={setTtsSpeed}
        history={history}
        onPlayItem={(item) => handleOpenPlayer(item)}
        onLoadItemIntoEditor={handleEditItem}
      />

      {/* Expressive Speech Guide Sheet (Screenshot 10) */}
      <ExpressionGuideSheet
        open={guideSheetOpen}
        onClose={() => setGuideSheetOpen(false)}
        onUseExample={(sample) => {
          setEditorInitialText(sample)
          setSection('tts')
        }}
      />

      {/* Searchable Voice Picker Sheet */}
      <VoicePickerSheet
        open={Boolean(voicePickerTarget)}
        title={voicePickerTarget === 'secondary' ? 'Add Co-Speaker Voice' : 'Select Voice'}
        voices={voices}
        selectedId={voicePickerTarget === 'secondary' ? secondaryVoiceId ?? undefined : selectedVoiceId}
        playingVoiceId={playingVoiceId}
        onSelect={(voice) => {
          if (voicePickerTarget === 'secondary') setSecondaryVoiceId(voice.id)
          else setSelectedVoiceId(voice.id)
        }}
        onAudition={handleAuditionVoice}
        onClose={() => setVoicePickerTarget(null)}
      />

      {/* Auth Modal */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(dev) => setDeveloper(dev)}
        subtitle={authModalSubtitle}
      />

      {/* Logout Confirmation Modal */}
      <LogoutModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        loading={loggingOut}
      />
    </div>
  )
}
