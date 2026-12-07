'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Home,
  AudioLines,
  Mic,
  FileAudio,
  History,
  Users,
  Image as ImageIcon,
  Menu,
  X,
  Search,
  Play,
  Download,
  ArrowRight,
  ChevronLeft,
  Languages,
} from 'lucide-react'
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

type WorkspaceSection = 'home' | 'voices' | 'tts' | 'clone' | 'stt' | 'history'

export function VoiceWorkspace() {
  const [section, setSection] = useState<WorkspaceSection>('home')
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [voices, setVoices] = useState<VoicePersona[]>(CURATED_VOICE_PERSONAS)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(CURATED_VOICE_PERSONAS[0].id)
  const [fishConfigured, setFishConfigured] = useState<boolean | null>(null)
  const [history, setHistory] = useState<GeneratedAudioItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [languageFilter, setLanguageFilter] = useState('all')
  const [quickPrompt, setQuickPrompt] = useState('')
  const [prefilledText, setPrefilledText] = useState<string | undefined>(undefined)

  useEffect(() => {
    fetch('/api/voice/models')
      .then((res) => res.json())
      .then((data) => {
        if (typeof data?.configured === 'boolean') setFishConfigured(data.configured)
        if (Array.isArray(data?.voices) && data.voices.length > 0) {
          setVoices(data.voices)
        }
      })
      .catch(() => {})
  }, [])

  const filteredVoices = voices.filter((v) => {
    const matchesQuery =
      !searchQuery.trim() ||
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.traits.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
    const matchesLang = languageFilter === 'all' || v.language === languageFilter
    return matchesQuery && matchesLang
  })

  const navItems: { id: WorkspaceSection; label: string; group: 'main' | 'tools' | 'library'; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', group: 'main', icon: Home },
    { id: 'voices', label: 'Voices', group: 'main', icon: Users },
    { id: 'tts', label: 'Text to Speech', group: 'tools', icon: AudioLines },
    { id: 'clone', label: 'Voice Cloning', group: 'tools', icon: Mic },
    { id: 'stt', label: 'Speech to Text', group: 'tools', icon: FileAudio },
    { id: 'history', label: 'Generation History', group: 'library', icon: History },
  ]

  const openTool = (tool: VoiceWorkbenchTab) => {
    setSection(tool)
    setMobileDrawerOpen(false)
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-card border-r border-border">
      <div className="flex items-center justify-between px-5 h-16 border-b border-border">
        <Link href="/voice" className="flex items-center gap-2">
          <PicturaLogo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label="Close workspace navigation"
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg hover:bg-secondary text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          {navItems
            .filter((item) => item.group === 'main')
            .map((item) => {
              const Icon = item.icon
              const active = section === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id)
                    setMobileDrawerOpen(false)
                  }}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              )
            })}
        </div>

        <div className="space-y-1">
          <p className="px-3.5 text-xs font-medium text-muted-foreground mb-2">Voice Products</p>
          {navItems
            .filter((item) => item.group === 'tools')
            .map((item) => {
              const Icon = item.icon
              const active = section === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id)
                    setMobileDrawerOpen(false)
                  }}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          <Link
            href="/studio"
            className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors"
          >
            <ImageIcon className="h-4 w-4 shrink-0" />
            <span>Image Studio</span>
          </Link>
        </div>

        <div className="space-y-1">
          <p className="px-3.5 text-xs font-medium text-muted-foreground mb-2">Library</p>
          {navItems
            .filter((item) => item.group === 'library')
            .map((item) => {
              const Icon = item.icon
              const active = section === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id)
                    setMobileDrawerOpen(false)
                  }}
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {history.length > 0 && (
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {history.length}
                    </span>
                  )}
                </button>
              )
            })}
        </div>
      </div>

      <div className="border-t border-border p-4 space-y-2">
        <Link
          href="/developers/signup"
          className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
        >
          Create Developer Account
        </Link>
        <Link
          href="/voice"
          className="flex w-full items-center justify-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Back to Voice Overview
        </Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close overlay"
            onClick={() => setMobileDrawerOpen(false)}
            className="flex-1 bg-foreground/30"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/95 backdrop-blur-sm px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
              {section === 'home' && 'Pictura Voice Workspace'}
              {section === 'voices' && 'Voice Library'}
              {section === 'tts' && 'Text to Speech'}
              {section === 'clone' && 'Voice Cloning'}
              {section === 'stt' && 'Speech to Text'}
              {section === 'history' && 'Generation History'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/api-docs"
              className="hidden sm:inline-flex items-center rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap shrink-0"
            >
              API Docs
            </Link>
            <Link
              href="/developers/signup"
              className="inline-flex items-center rounded-full bg-foreground px-4 py-2 text-xs font-medium text-background hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Sign up free
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-5xl w-full mx-auto space-y-8">
          {/* HOME VIEW */}
          {section === 'home' && (
            <>
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                  What would you like to voice today?
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground">
                  Synthesize expressive speech, clone custom voices in 15 seconds, or transcribe audio with Pictura Voice.
                </p>
              </div>

              {/* 2x2 Quick Launch Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => openTool('tts')}
                  className="text-left rounded-2xl border border-border bg-card p-5 hover:border-primary transition-colors space-y-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                    <AudioLines className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-foreground">Text to Speech</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Generate natural narration with inline emotion tags and S3 Pro.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openTool('clone')}
                  className="text-left rounded-2xl border border-border bg-card p-5 hover:border-primary transition-colors space-y-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Mic className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-foreground">Voice Cloning</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Record or upload a short clip to create a private custom voice model.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openTool('stt')}
                  className="text-left rounded-2xl border border-border bg-card p-5 hover:border-primary transition-colors space-y-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                    <FileAudio className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-foreground">Speech to Text</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Convert audio files or mic recordings into timestamped transcripts.
                    </p>
                  </div>
                </button>

                <Link
                  href="/studio"
                  className="text-left rounded-2xl border border-border bg-card p-5 hover:border-primary transition-colors space-y-3 block"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-foreground">Image Studio</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Switch to Pictura&apos;s visual studio for editorial artwork and storyboards.
                    </p>
                  </div>
                </Link>
              </div>

              {/* Featured Voices Strip */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-foreground">Featured Voices</h3>
                  <button
                    type="button"
                    onClick={() => setSection('voices')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Browse all voices
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {voices.slice(0, 6).map((voice) => (
                    <button
                      key={voice.id}
                      type="button"
                      onClick={() => {
                        setSelectedVoiceId(voice.id)
                        setSection('tts')
                      }}
                      className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-3.5 text-left hover:border-primary transition-colors"
                    >
                      <img
                        src={voice.avatar}
                        alt={voice.name}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 rounded-xl object-cover object-top shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{voice.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{voice.role}</p>
                        <p className="text-xs text-muted-foreground/80 truncate mt-0.5">
                          {voice.traits.slice(0, 2).join(' · ')}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Voice Prompt Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!quickPrompt.trim()) return
                  setPrefilledText(quickPrompt.trim())
                  setQuickPrompt('')
                  setSection('tts')
                }}
                className="rounded-2xl border border-border bg-card p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
              >
                <label htmlFor="workspace-quick-prompt" className="sr-only">
                  Quick speech prompt
                </label>
                <input
                  id="workspace-quick-prompt"
                  type="text"
                  value={quickPrompt}
                  onChange={(e) => setQuickPrompt(e.target.value)}
                  placeholder="Type anything to speak right now — e.g. (excited) Welcome to Pictura Voice..."
                  className="flex-1 h-10 bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!quickPrompt.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 h-10 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  Voice it
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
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
                    placeholder="Search voices by name, role, or style..."
                    className="w-full h-11 rounded-full border border-border bg-card pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="relative flex items-center">
                  <Languages className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
                  <select
                    aria-label="Filter voices by language"
                    value={languageFilter}
                    onChange={(e) => setLanguageFilter(e.target.value)}
                    className="h-11 rounded-full border border-border bg-card pl-10 pr-5 text-sm font-medium text-foreground focus:outline-none focus:border-primary"
                  >
                    <option value="all">All languages</option>
                    {VOICE_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredVoices.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-2">
                  <p className="text-sm font-medium text-foreground">No matching voices found</p>
                  <p className="text-xs text-muted-foreground">Try clearing your search or selecting All languages.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredVoices.map((voice) => {
                    const isSelected = voice.id === selectedVoiceId
                    return (
                      <div
                        key={voice.id}
                        className={`rounded-2xl border bg-card overflow-hidden transition-colors ${
                          isSelected ? 'border-primary' : 'border-border'
                        }`}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-secondary">
                          <img
                            src={voice.avatar}
                            alt={voice.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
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
                            className="w-full h-9 rounded-full bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity"
                          >
                            Use in Text to Speech
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* WORKBENCH VIEWS (TTS, CLONE, STT) */}
          {(section === 'tts' || section === 'clone' || section === 'stt') && (
            <VoiceWorkbench
              voices={voices}
              selectedVoiceId={selectedVoiceId}
              onSelectVoice={setSelectedVoiceId}
              onVoiceCloned={(newVoice) => setVoices((prev) => [newVoice, ...prev])}
              onAudioGenerated={(item) => setHistory((prev) => [item, ...prev])}
              activeTab={section}
              onTabChange={(nextTab) => setSection(nextTab)}
              fishConfigured={fishConfigured}
              initialText={prefilledText}
            />
          )}

          {/* HISTORY VIEW */}
          {section === 'history' && (
            <div className="space-y-4">
              {history.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-4">
                  <p className="text-base font-semibold text-foreground">No voice generations yet</p>
                  <p className="text-sm text-muted-foreground">
                    Clips you synthesize in Text to Speech appear here for instant replay and download.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSection('tts')}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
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
                      <div className="flex items-center gap-2 shrink-0">
                        {item.audioUrl && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const audio = new Audio(item.audioUrl)
                                audio.play().catch(() => {})
                              }}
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
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
