'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Home,
  AudioLines,
  Mic,
  Captions,
  BookOpen,
  History,
  Users,
  Image as ImageIcon,
  PanelLeft,
  X,
  Search,
  Play,
  Pause,
  Download,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Languages,
  Headphones,
  Plus,
  CreditCard,
  FolderOpen,
  LogOut,
  Check,
  KeyRound,
  LayoutDashboard,
  Sliders,
} from 'lucide-react'
import { toast } from 'sonner'
import { PicturaLogo } from './pictura-logo'
import {
  CURATED_VOICE_PERSONAS,
  VOICE_LANGUAGES,
  type VoicePersona,
} from '@/lib/fish-audio'
import {
  VoiceWorkbench,
  type VoiceWorkbenchTab,
  type GeneratedAudioItem,
} from './voice-workbench'
import { AuthModal, LogoutModal, type ModalDeveloper } from './auth-modals'

type WorkspaceSection =
  | 'home'
  | 'voices'
  | 'tts'
  | 'clone'
  | 'stt'
  | 'audiobooks'
  | 'library'
  | 'history'
  | 'billing'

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
  const [workspaceMode, setWorkspaceMode] = useState<'creative' | 'api'>('creative')

  // Voices & Audio state
  const [voices, setVoices] = useState<VoicePersona[]>(CURATED_VOICE_PERSONAS)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(CURATED_VOICE_PERSONAS[0].id)
  const [fishConfigured, setFishConfigured] = useState<boolean | null>(null)
  const [history, setHistory] = useState<GeneratedAudioItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [languageFilter, setLanguageFilter] = useState('all')
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null)
  const auditionAudioRef = useRef<HTMLAudioElement | null>(null)

  // Auth & Account UI state
  const [developer, setDeveloper] = useState<ModalDeveloper | null>(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalSubtitle, setAuthModalSubtitle] = useState('Log in to enjoy unlimited voice')
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  // Top-bar language picker
  const [uiLang, setUiLang] = useState('en')
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const langMenuRef = useRef<HTMLDivElement | null>(null)
  const accountMenuRef = useRef<HTMLDivElement | null>(null)

  // Billing view state
  const [billingScope, setBillingScope] = useState<'individual' | 'team'>('individual')
  const [billedAnnually, setBilledAnnually] = useState(true)

  const getSessionHeaders = (): Record<string, string> => {
    if (typeof window === 'undefined') return {}
    const token = localStorage.getItem('pictura_session')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  useEffect(() => {
    // Support ?tab=clone or ?tab=stt deep links
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const tab = params.get('tab')
      if (tab === 'tts' || tab === 'clone' || tab === 'stt' || tab === 'voices' || tab === 'billing') {
        setSection(tab)
      }
    }

    fetch('/api/voice/models')
      .then((res) => res.json())
      .then((data) => {
        if (typeof data?.configured === 'boolean') setFishConfigured(data.configured)
        if (Array.isArray(data?.voices) && data.voices.length > 0) {
          setVoices(data.voices)
        }
      })
      .catch(() => {})

    fetch('/api/developers/auth/session', {
      credentials: 'include',
      headers: getSessionHeaders(),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.developer) {
          setDeveloper(data.developer)
        }
      })
      .catch(() => {})

    return () => {
      auditionAudioRef.current?.pause()
    }
  }, [])

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false)
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false)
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

  const filteredVoices = voices.filter((v) => {
    const matchesQuery =
      !searchQuery.trim() ||
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.traits.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
    const matchesLang = languageFilter === 'all' || v.language === languageFilter
    return matchesQuery && matchesLang
  })

  const navigateSection = (next: WorkspaceSection) => {
    setSection(next)
    setMobileDrawerOpen(false)
  }

  const pageTitleMap: Record<WorkspaceSection, string> = {
    home: 'Home',
    voices: 'Voices',
    tts: 'Text to Speech',
    clone: 'Create Voice',
    stt: 'Speech to Text',
    audiobooks: 'Audiobooks',
    library: 'Asset Library',
    history: 'Generation History',
    billing: 'Billing',
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-card border-r border-border">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-border">
        <Link href="/" prefetch={false} className="flex items-center gap-2">
          <PicturaLogo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => {
            setMobileDrawerOpen(false)
            setSidebarOpen((prev) => !prev)
          }}
          aria-label="Toggle sidebar"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <PanelLeft className="h-4 w-4 hidden lg:block" />
          <X className="h-4 w-4 lg:hidden" />
        </button>
      </div>

      {/* Mode Switcher Pill (Creative / Developer API) */}
      <div className="px-3 pt-3">
        <div className="flex items-center justify-between rounded-full border border-border bg-background p-1">
          <button
            type="button"
            onClick={() => setWorkspaceMode('creative')}
            className={`flex-1 rounded-full py-1.5 text-xs font-medium transition-colors ${
              workspaceMode === 'creative'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Creative
          </button>
          <Link
            href="/developers/dashboard"
            prefetch={false}
            className="flex-1 rounded-full py-1.5 text-center text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Developer
          </Link>
        </div>
      </div>

      {/* Sidebar Nav Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div className="space-y-1">
          <button
            type="button"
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
              onClick={() => navigateSection('voices')}
              className={`flex-1 flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                section === 'voices'
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
              }`}
            >
              <Users className="h-4 w-4 shrink-0" />
              <span>Voices</span>
            </button>
            <button
              type="button"
              onClick={() => navigateSection('clone')}
              aria-label="Create new voice"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => navigateSection('clone')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'clone'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <Mic className="h-4 w-4 shrink-0" />
            <span>Create Voice</span>
          </button>
        </div>

        {/* PRODUCTS GROUP */}
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-muted-foreground mb-1.5">Products</p>
          <button
            type="button"
            onClick={() => navigateSection('audiobooks')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'audiobooks'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Audiobooks</span>
          </button>
          <button
            type="button"
            onClick={() => navigateSection('tts')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'tts'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <AudioLines className="h-4 w-4 shrink-0" />
            <span>Text to Speech</span>
          </button>
          <button
            type="button"
            onClick={() => navigateSection('stt')}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              section === 'stt'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <Captions className="h-4 w-4 shrink-0" />
            <span>Speech to Text</span>
          </button>
          <Link
            href="/studio"
            prefetch={false}
            className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors"
          >
            <span className="flex items-center gap-3">
              <ImageIcon className="h-4 w-4 shrink-0" />
              <span>Image &amp; Video</span>
            </span>
            <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
              New
            </span>
          </Link>
        </div>

        {/* PLATFORM GROUP */}
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-muted-foreground mb-1.5">Platform</p>
          <button
            type="button"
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
          {developer && (
            <button
              type="button"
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
          )}
          <Link
            href="/docs"
            prefetch={false}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors"
          >
            <KeyRound className="h-4 w-4 shrink-0" />
            <span>Voice API Docs</span>
          </Link>
        </div>
      </div>

      {/* Bottom CTA */}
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
          className="w-full h-10 rounded-full border border-border bg-secondary text-foreground text-xs font-semibold tracking-wide uppercase hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
        >
          {developer ? 'Billing & Usage' : 'Log in / Sign up'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      {sidebarOpen && (
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close sidebar overlay"
            onClick={() => setMobileDrawerOpen(false)}
            className="flex-1 bg-foreground/35"
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top App Bar — Matching Reference Screenshots 4 & 10 */}
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-3">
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
              <PanelLeft className="h-4 w-4" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-foreground truncate">
              {pageTitleMap[section]}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Translate / Language Dropdown */}
            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                aria-label="Select voice language"
                aria-expanded={langMenuOpen}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-secondary transition-colors"
              >
                <Languages className="h-4 w-4" />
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

            {/* Support / Docs Button */}
            <Link
              href="/docs"
              prefetch={false}
              aria-label="Voice API documentation and support"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-secondary transition-colors"
            >
              <Headphones className="h-4 w-4" />
            </Link>

            {/* Auth Action: Login / Sign up Pill OR Signed-In Account Pill */}
            {developer ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card pl-3 pr-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  <span className="max-w-[90px] truncate">{developer.name || 'My Team'}</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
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
                        <span className="rounded-full bg-card border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Active
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{developer.email}</p>
                    </div>

                    {typeof developer.credits === 'number' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground">Account Balance</span>
                          <span className="font-mono tabular-nums text-muted-foreground">
                            {developer.credits.toLocaleString('en-US')}
                          </span>
                        </div>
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
                        <span>Billing &amp; Credits</span>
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
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-6xl w-full mx-auto space-y-6">
          {/* HOME VIEW — MATCHING SCREENSHOTS 4 & 10 */}
          {section === 'home' && (
            <>
              {/* 2x2 Quick Action Cards with Crisp Flat Acoustic Wave Motifs */}
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3.5 sm:gap-5">
                {[
                  {
                    id: 'tts' as const,
                    title: 'Text to Speech',
                    icon: AudioLines,
                  },
                  {
                    id: 'clone' as const,
                    title: 'Voice Cloning',
                    icon: Mic,
                  },
                  {
                    id: 'stt' as const,
                    title: 'Speech to Text',
                    icon: Captions,
                  },
                  {
                    id: 'audiobooks' as const,
                    title: 'Audiobooks',
                    icon: BookOpen,
                  },
                ].map((card) => {
                  const Icon = card.icon
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => navigateSection(card.id)}
                      className="relative overflow-hidden text-left rounded-[22px] border border-border bg-card p-5 sm:p-6 hover:border-primary transition-colors min-h-[124px] sm:min-h-[144px] flex flex-col justify-between"
                    >
                      <SubtleWaveLines className="absolute right-0 bottom-2 w-44 h-20" />
                      <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-foreground">
                        <Icon className="h-4 w-4 text-primary" />
                      </div>
                      <p className="relative z-10 text-sm sm:text-base font-semibold text-foreground mt-4">
                        {card.title}
                      </p>
                    </button>
                  )
                })}
              </div>

              {/* Wide Featured Banner: Image & Video New (Matching Screenshot 10) */}
              <Link
                href="/studio"
                prefetch={false}
                className="group block rounded-[22px] border border-border bg-card p-5 hover:border-primary transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
                      <ImageIcon className="h-4 w-4" />
                    </div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-semibold text-foreground">
                        Image &amp; Video
                      </h2>
                      <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        New
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground max-w-md">
                      Generate and sync editorial visuals, cinematic clips, and voiceovers in Pictura Studio
                    </p>
                  </div>

                  {/* Layered Visual Thumbnail Stack */}
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <div className="flex items-center -space-x-3">
                      <img
                        src="/images/deck-fashion.jpg"
                        alt="Pictura visual preview"
                        referrerPolicy="no-referrer"
                        className="h-14 w-12 rounded-xl object-cover border-2 border-card -rotate-6"
                      />
                      <img
                        src="/images/voice/voice_portrait_latina_woman_1796638254739.jpg"
                        alt="Pictura creator preview"
                        referrerPolicy="no-referrer"
                        className="h-16 w-14 rounded-xl object-cover object-top border-2 border-card relative z-10"
                      />
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background group-hover:bg-primary transition-colors">
                      <Plus className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>

              {/* Spotlight Feature Card (Matching Screenshot 4) */}
              <div className="rounded-[24px] border border-border bg-card overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                  <div className="lg:col-span-5 xl:col-span-6 p-6 sm:p-8 space-y-3.5">
                    <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                      Pictura Voice S3 Pro is live
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Studio-grade expressive speech with emotion tags and instant cloning.
                    </p>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => navigateSection('tts')}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90 transition-opacity"
                      >
                        <span>Try now</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="lg:col-span-7 xl:col-span-6 bg-secondary/50 p-4 sm:p-5 border-t lg:border-t-0 lg:border-l border-border">
                    <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                      {CURATED_VOICE_PERSONAS.slice(0, 6).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleAuditionVoice(p)}
                          aria-label={`Preview ${p.name}`}
                          className="group relative aspect-square rounded-xl overflow-hidden border border-border bg-card"
                        >
                          <img
                            src={p.avatar}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                          <span
                            className={`absolute inset-0 flex items-center justify-center bg-foreground/35 text-background transition-opacity ${
                              playingVoiceId === p.id
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            {playingVoiceId === p.id ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4 fill-current ml-0.5" />
                            )}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Projects / Recent Generations Section (Matching Screenshot 4 Bottom) */}
              <div className="space-y-3.5 pt-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">Projects</h2>
                  <button
                    type="button"
                    onClick={() => navigateSection('voices')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Browse all voices
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {history.length === 0 ? (
                  <div className="rounded-[22px] border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
                        <AudioLines className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Start your first voice project
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Generated speech clips, audiobooks, and transcripts appear right here.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateSection('tts')}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                    >
                      <span>Open Text to Speech</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {history.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.voiceAvatar && (
                            <img
                              src={item.voiceAvatar}
                              alt={item.voiceName}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 rounded-full object-cover object-top shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{item.text}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.voiceName} · {item.model} · {item.createdAt}
                            </p>
                          </div>
                        </div>
                        {item.audioUrl && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => new Audio(item.audioUrl).play().catch(() => {})}
                              className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90"
                              aria-label="Play project audio"
                            >
                              <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                            </button>
                            <a
                              href={item.audioUrl}
                              download={`pictura-${item.id}.${item.format}`}
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-secondary"
                              aria-label="Download project audio"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* VOICES LIBRARY VIEW */}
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
                        <p className="text-xs text-muted-foreground">
                          {voice.traits.join(' · ')}
                        </p>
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

          {/* WORKBENCH VIEWS (TTS, CLONE, STT, AUDIOBOOKS) */}
          {(section === 'tts' || section === 'clone' || section === 'stt' || section === 'audiobooks') && (
            <div className="space-y-5">
              {section === 'audiobooks' && (
                <div className="rounded-2xl border border-border bg-secondary/40 p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Long-Form Audiobook Narration</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Paste chapter prose below and insert emotion cues like (calm) or (whisper) for expressive pacing.
                    </p>
                  </div>
                  <Sliders className="h-4 w-4 text-primary shrink-0" />
                </div>
              )}

              <VoiceWorkbench
                voices={voices}
                selectedVoiceId={selectedVoiceId}
                onSelectVoice={setSelectedVoiceId}
                onVoiceCloned={(newVoice) => setVoices((prev) => [newVoice, ...prev])}
                onAudioGenerated={(item) => setHistory((prev) => [item, ...prev])}
                activeTab={
                  section === 'audiobooks' ? 'tts' : (section as VoiceWorkbenchTab)
                }
                onTabChange={(nextTab) => setSection(nextTab)}
                fishConfigured={fishConfigured}
                isAuthenticated={Boolean(developer)}
                onRequireAuth={() =>
                  openAuthPopup('Log in to synthesize, clone, and transcribe studio audio')
                }
              />
            </div>
          )}

          {/* ASSET LIBRARY / HISTORY VIEWS */}
          {(section === 'library' || section === 'history') && (
            <div className="space-y-4">
              {history.length === 0 ? (
                <div className="rounded-[22px] border border-border bg-card p-10 text-center space-y-4">
                  <p className="text-base font-semibold text-foreground">
                    {section === 'library' ? 'Your asset library is empty' : 'No voice generations yet'}
                  </p>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Synthesize speech or clone a voice to save studio audio clips here for instant replay and download.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateSection('tts')}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90"
                  >
                    Open Text to Speech
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {item.voiceAvatar && (
                          <img
                            src={item.voiceAvatar}
                            alt={item.voiceName}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-full object-cover object-top shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{item.text}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {item.voiceName} · {item.model} · {item.createdAt}
                          </p>
                        </div>
                      </div>
                      {item.audioUrl && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => new Audio(item.audioUrl).play().catch(() => {})}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary"
                          >
                            <Play className="h-3.5 w-3.5" />
                            Play
                          </button>
                          <a
                            href={item.audioUrl}
                            download={`pictura-${item.id}.${item.format}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* BILLING VIEW — Strictly gated to signed-in developer accounts */}
          {section === 'billing' && (
            !developer ? (
              <div className="max-w-lg w-full rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  Sign in to view billing &amp; usage
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Billing details and account balances are only available after signing in to your Pictura developer account.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => openAuthPopup('Log in to access your billing and API usage')}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    Log in / Sign up
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateSection('tts')}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-border bg-background px-5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
                  >
                    Back to Text to Speech
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5 max-w-3xl w-full">
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                  {developer.name || 'My Workspace'}
                </h2>

                {/* Current Plan Card */}
                <div className="rounded-[22px] border border-border bg-card p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground">Current Plan</p>
                    <Link
                      href="/developers/dashboard"
                      prefetch={false}
                      className="inline-flex h-9 items-center rounded-full bg-foreground px-4 text-xs font-semibold text-background hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      Open Developer Dashboard
                    </Link>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-semibold text-foreground">Pay-As-You-Go</span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Billed per successful API request with automatic local currency conversion.
                  </p>
                </div>

                {/* Balance Card */}
                <div className="rounded-[22px] border border-border bg-card p-5 sm:p-6 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground">Account Balance</p>
                    <Link
                      href="/developers/dashboard"
                      prefetch={false}
                      className="inline-flex h-9 items-center rounded-full bg-secondary border border-border px-4 text-xs font-semibold text-foreground hover:bg-secondary/80 transition-colors whitespace-nowrap"
                    >
                      Manage in Dashboard
                    </Link>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-semibold font-mono tabular-nums text-foreground">
                      {typeof developer.credits === 'number'
                        ? developer.credits.toLocaleString('en-US')
                        : '0'}
                    </span>
                    <span className="text-sm text-muted-foreground">Available Balance</span>
                  </div>
                </div>

                {/* Individual / Team Switcher + Annual Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="inline-flex rounded-full border border-border bg-secondary/60 p-1">
                    <button
                      type="button"
                      onClick={() => setBillingScope('individual')}
                      className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                        billingScope === 'individual'
                          ? 'bg-card text-foreground border border-border'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Individual
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingScope('team')}
                      className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                        billingScope === 'team'
                          ? 'bg-card text-foreground border border-border'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Team &amp; Enterprise
                    </button>
                  </div>

                  <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs font-medium text-foreground">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={billedAnnually}
                      onClick={() => setBilledAnnually((prev) => !prev)}
                      className={`relative h-6 w-11 rounded-full transition-colors ${
                        billedAnnually ? 'bg-foreground' : 'bg-secondary border border-border'
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-card transition-transform ${
                          billedAnnually ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    <span>Billed Annually</span>
                  </label>
                </div>
              </div>
            )
          )}
        </main>
      </div>

      {/* Exact Auth Popup Modal (Screenshots 1 & 2) */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(dev) => setDeveloper(dev)}
        subtitle={authModalSubtitle}
      />

      {/* Exact Logout Confirmation Popup Modal (Screenshot 5) */}
      <LogoutModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        loading={loggingOut}
      />
    </div>
  )
}
