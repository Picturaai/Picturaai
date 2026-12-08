'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import { VoiceSheet } from './voice-studio-primitives'
import {
  Search,
  Plus,
  ChevronRight,
  ChevronLeft,
  Play,
  Pause,
  List,
  Settings,
  Link2,
  Download,
  History,
  SlidersHorizontal,
  Tag,
  Trash2,
  Volume2,
  AudioLines,
  Check,
  X,
  UserPlus,
  Loader2,
} from './voice-studio-icons'
import { EmotionIcon, PauseCircleIcon, GenerateIcon } from './voice-studio-icons'
import { toast } from 'sonner'
import {
  AFRICAN_STORY_SPEAKERS,
  AFRICAN_STORY_TEMPLATES,
  createBlankStoryProject,
  formatStoryScriptForFishAudio,
  searchStoryProjectsAndTemplates,
  type AfricanStoryTemplate,
  type StoryBlock,
  type StoryChapter,
} from '@/lib/african-story-samples'
import type { FishTtsModel, VoicePersona } from '@/lib/fish-audio'
import {
  formatShortTimestamp,
  type StudioGenerationItem,
} from '@/lib/voice-studio-utils'

const EXPRESSIVE_TAGS = [
  { tag: '[pause]', label: 'Pause', desc: 'Short dramatic breath' },
  { tag: '[long pause]', label: 'Long pause', desc: 'Scene beat silence' },
  { tag: '[soft]', label: 'Soft', desc: 'Gentle intimate delivery' },
  { tag: '[whisper]', label: 'Whisper', desc: 'Hushed close-mic tone' },
  { tag: '[dramatic]', label: 'Dramatic', desc: 'Deep cinema gravity' },
  { tag: '[warm]', label: 'Warm', desc: 'Fireside storytelling' },
]

const STORY_MODELS: Array<{ id: FishTtsModel; label: string }> = [
  { id: 's3-pro', label: 'S3 Pro' },
  { id: 's2-pro', label: 'S2 Pro' },
  { id: 's1', label: 'S1 Fast' },
]

const ALL_SPEAKERS = Object.values(AFRICAN_STORY_SPEAKERS)

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s < 10 ? '0' : ''}${s}`
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  const token = localStorage.getItem('pictura_session')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function FormattedScriptPreview({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g)
  return (
    <p className="text-base sm:text-lg leading-[1.8] text-foreground whitespace-pre-wrap">
      {parts.map((part, i) => {
        if (/^\[[^\]]+\]$/.test(part)) {
          return (
            <span
              key={i}
              className="inline-flex items-center mx-0.5 rounded-md bg-secondary border border-border px-1.5 py-0.5 font-mono text-xs text-primary align-baseline"
            >
              {part}
            </span>
          )
        }
        return <React.Fragment key={i}>{part}</React.Fragment>
      })}
    </p>
  )
}

interface VoiceAudiobooksStudioProps {
  voices: VoicePersona[]
  userProjects: AfricanStoryTemplate[]
  onUpdateProjects: (next: AfricanStoryTemplate[]) => void
  onActiveProjectTitleChange?: (title: string | null) => void
  onGenerationSaved: (item: StudioGenerationItem) => void
  onSessionExpired?: () => void
}

export function VoiceAudiobooksStudio({
  voices,
  userProjects,
  onUpdateProjects,
  onActiveProjectTitleChange,
  onGenerationSaved,
  onSessionExpired,
}: VoiceAudiobooksStudioProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeProject, setActiveProject] = useState<AfricanStoryTemplate | null>(null)
  const [activeChapterId, setActiveChapterId] = useState<string>('')
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)
  const [speakerPickerBlockId, setSpeakerPickerBlockId] = useState<string | null>(null)

  // Sample switcher & real Fish Audio playback state
  const [selectedSampleId, setSelectedSampleId] = useState<string>(AFRICAN_STORY_TEMPLATES[0].id)
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [audioCurrentTime, setAudioCurrentTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioCacheRef = useRef<Map<string, string>>(new Map())
  const playbackAbortRef = useRef<AbortController | null>(null)

  // Story Studio Editor controls
  const [chaptersOpen, setChaptersOpen] = useState(false)
  const [tagsPopoverOpen, setTagsPopoverOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [narrationSpeed, setNarrationSpeed] = useState(1.0)
  const [storyModel, setStoryModel] = useState<FishTtsModel>('s3-pro')
  const [chapterTakes, setChapterTakes] = useState<
    Array<{ id: string; title: string; audioUrl: string; createdAt: string; model: string }>
  >([])
  const [generatingChapter, setGeneratingChapter] = useState(false)
  const [lastGeneratedUrl, setLastGeneratedUrl] = useState<string | null>(null)

  const selectedSample = useMemo(
    () =>
      AFRICAN_STORY_TEMPLATES.find((t) => t.id === selectedSampleId) ||
      AFRICAN_STORY_TEMPLATES[0],
    [selectedSampleId]
  )

  const { projects: filteredProjects, templates: filteredTemplates } = useMemo(
    () => searchStoryProjectsAndTemplates(userProjects, AFRICAN_STORY_TEMPLATES, searchQuery),
    [userProjects, searchQuery]
  )

  // Combine our 4 African story narrators with any live Fish Audio voices for speaker reassignment
  const speakerOptions = useMemo(() => {
    const liveExtras = voices
      .filter((v) => v.referenceId && !ALL_SPEAKERS.some((s) => s.referenceId === v.referenceId))
      .slice(0, 6)
      .map((v) => ({
        id: v.id,
        referenceId: v.referenceId!,
        name: v.name,
        role: v.role,
        avatar: v.avatar,
        accentNote: v.accent,
      }))
    return [...ALL_SPEAKERS, ...liveExtras]
  }, [voices])

  const resolveSpeaker = (speakerId: string) =>
    speakerOptions.find((s) => s.id === speakerId) || AFRICAN_STORY_SPEAKERS.tunde

  useEffect(() => {
    onActiveProjectTitleChange?.(activeProject ? activeProject.title : null)
    return () => {
      onActiveProjectTitleChange?.(null)
    }
  }, [activeProject, onActiveProjectTitleChange])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSpeakerPickerBlockId(null)
        setTagsPopoverOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const cache = audioCacheRef.current
    return () => {
      playbackAbortRef.current?.abort()
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      cache.forEach((url) => URL.revokeObjectURL(url))
      cache.clear()
    }
  }, [])

  const stopPlayback = () => {
    playbackAbortRef.current?.abort()
    playbackAbortRef.current = null
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setPlayingId(null)
    setLoadingAudioId(null)
  }

  /**
   * Calls Pictura's live server-side Fish Audio endpoint (/api/voice/tts) to synthesize real studio audio.
   */
  const synthesizeViaFishAudio = async (
    text: string,
    referenceId: string,
    signal?: AbortSignal
  ): Promise<{ url: string; usedModel: string } | null> => {
    const res = await fetch('/api/voice/tts', {
      method: 'POST',
      credentials: 'include',
      signal,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        text: formatStoryScriptForFishAudio(text),
        referenceId,
        model: storyModel,
        format: 'mp3',
        speed: narrationSpeed,
      }),
    })

    if (res.status === 401) {
      toast.error('Your session expired. Please sign in again.')
      onSessionExpired?.()
      return null
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      toast.error(err?.error || 'Could not synthesize audio right now.')
      return null
    }

    const usedModel = res.headers.get('X-Voice-Model') || storyModel
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    return { url, usedModel }
  }

  const playUrl = async (id: string, url: string) => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    const audio = new Audio(url)
    audioRef.current = audio
    setAudioCurrentTime(0)
    setAudioDuration(0)
    setPlayingId(id)

    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) setAudioDuration(audio.duration)
    }
    audio.ontimeupdate = () => {
      setAudioCurrentTime(audio.currentTime)
    }
    audio.onended = () => {
      setPlayingId(null)
      setAudioCurrentTime(0)
    }
    audio.onerror = () => {
      setPlayingId(null)
      toast.error('Audio playback could not start.')
    }

    try {
      await audio.play()
    } catch {
      setPlayingId(null)
      toast.error('Tap Play again to start audio playback.')
    }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value)
    if (audioRef.current && Number.isFinite(nextTime)) {
      audioRef.current.currentTime = nextTime
      setAudioCurrentTime(nextTime)
    }
  }

  const handlePlayTemplateSample = async (template: AfricanStoryTemplate) => {
    const sampleKey = `sample-${template.id}`
    setSelectedSampleId(template.id)

    if (playingId === sampleKey) {
      stopPlayback()
      return
    }

    stopPlayback()

    const cacheKey = `${template.id}:${storyModel}:${narrationSpeed}`
    const cachedUrl = audioCacheRef.current.get(cacheKey)
    if (cachedUrl) {
      await playUrl(sampleKey, cachedUrl)
      return
    }

    const controller = new AbortController()
    playbackAbortRef.current = controller
    setLoadingAudioId(sampleKey)

    try {
      const leadSpeaker = template.speakers[0] || AFRICAN_STORY_SPEAKERS.tunde
      const result = await synthesizeViaFishAudio(
        template.sampleNarration,
        leadSpeaker.referenceId,
        controller.signal
      )
      if (!result || controller.signal.aborted) return
      audioCacheRef.current.set(cacheKey, result.url)
      setLoadingAudioId(null)
      await playUrl(sampleKey, result.url)
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        toast.error('Network error while contacting voice engine.')
      }
      setLoadingAudioId(null)
    }
  }

  const handleOpenTemplateOrProject = (item: AfricanStoryTemplate) => {
    stopPlayback()
    const cloned: AfricanStoryTemplate = {
      ...item,
      chapters: item.chapters.map((ch) => ({
        ...ch,
        blocks: ch.blocks.map((b) => ({ ...b })),
      })),
    }
    setActiveProject(cloned)
    setActiveChapterId(cloned.chapters[0]?.id || '')
    setEditingBlockId(null)
    setSpeakerPickerBlockId(null)
    setChaptersOpen(false)
    setSettingsOpen(false)
    setHistoryOpen(false)
    setTagsPopoverOpen(false)
    setLastGeneratedUrl(null)
  }

  const handleCreateNewProject = () => {
    const num = userProjects.length + 1
    const created = createBlankStoryProject(`Lagos Studio Story ${num}`)
    onUpdateProjects([created, ...userProjects])
    handleOpenTemplateOrProject(created)
    toast.success('Created new Story Studio project')
  }

  const handleDeleteUserProject = (projectId: string) => {
    onUpdateProjects(userProjects.filter((p) => p.id !== projectId))
    toast.success('Removed project')
  }

  const persistActiveProject = (updated: AfricanStoryTemplate) => {
    setActiveProject(updated)
    const savedCopy: AfricanStoryTemplate = {
      ...updated,
      isTemplate: false,
      badge: 'Your audio jobs',
      updatedAt: 'Just now',
    }
    const exists = userProjects.some((p) => p.id === savedCopy.id)
    if (exists) {
      onUpdateProjects(userProjects.map((p) => (p.id === savedCopy.id ? savedCopy : p)))
    } else if (!updated.isTemplate) {
      onUpdateProjects([savedCopy, ...userProjects])
    }
  }

  const activeChapter: StoryChapter | null = useMemo(() => {
    if (!activeProject) return null
    return (
      activeProject.chapters.find((c) => c.id === activeChapterId) ||
      activeProject.chapters[0] ||
      null
    )
  }, [activeProject, activeChapterId])

  const updateActiveChapter = (updater: (chapter: StoryChapter) => StoryChapter) => {
    if (!activeProject || !activeChapter) return
    const nextChapters = activeProject.chapters.map((ch) =>
      ch.id === activeChapter.id ? updater(ch) : ch
    )
    persistActiveProject({ ...activeProject, chapters: nextChapters })
  }

  const handleUpdateBlockText = (blockId: string, nextText: string) => {
    updateActiveChapter((ch) => ({
      ...ch,
      blocks: ch.blocks.map((b) => (b.id === blockId ? { ...b, text: nextText } : b)),
    }))
  }

  const handleDeleteBlock = (blockId: string) => {
    if (!activeChapter || activeChapter.blocks.length <= 1) {
      toast.info('A chapter needs at least one script block')
      return
    }
    updateActiveChapter((ch) => ({
      ...ch,
      blocks: ch.blocks.filter((b) => b.id !== blockId),
    }))
    if (editingBlockId === blockId) setEditingBlockId(null)
  }

  const handleChangeBlockSpeaker = (blockId: string, speakerId: string) => {
    updateActiveChapter((ch) => ({
      ...ch,
      blocks: ch.blocks.map((b) => (b.id === blockId ? { ...b, speakerId } : b)),
    }))
    setSpeakerPickerBlockId(null)
    toast.success(`Narrator switched to ${resolveSpeaker(speakerId).name}`)
  }

  const handleInsertTag = (tag: string) => {
    if (!activeChapter || activeChapter.blocks.length === 0) return
    const targetId = editingBlockId || activeChapter.blocks[activeChapter.blocks.length - 1].id
    updateActiveChapter((ch) => ({
      ...ch,
      blocks: ch.blocks.map((b) =>
        b.id === targetId ? { ...b, text: `${b.text.trimEnd()} ${tag} ` } : b
      ),
    }))
    setTagsPopoverOpen(false)
    toast.success(`Inserted ${tag}`)
  }

  const handleAutoPausePass = () => {
    if (!activeChapter) return
    updateActiveChapter((ch) => ({
      ...ch,
      blocks: ch.blocks.map((b) => {
        if (b.text.includes('[pause]')) return b
        const idx = b.text.indexOf('. ')
        if (idx === -1) return b
        return {
          ...b,
          text: `${b.text.slice(0, idx + 1)} [pause] ${b.text.slice(idx + 2)}`,
        }
      }),
    }))
    toast.success('Inserted natural [pause] cues across chapter')
  }

  const handleAddBlock = () => {
    if (!activeChapter) return
    const lastSpeakerId = activeChapter.blocks[activeChapter.blocks.length - 1]?.speakerId
    const nextSpeaker =
      ALL_SPEAKERS.find((s) => s.id !== lastSpeakerId) || AFRICAN_STORY_SPEAKERS.zainab
    const newBlock: StoryBlock = {
      id: `blk-${Date.now()}`,
      speakerId: nextSpeaker.id,
      text: '[soft] Continue the scene here...',
    }
    updateActiveChapter((ch) => ({
      ...ch,
      blocks: [...ch.blocks, newBlock],
    }))
    setEditingBlockId(newBlock.id)
  }

  const handleAddChapter = () => {
    if (!activeProject) return
    const nextNum = activeProject.chapters.length + 1
    const newChapter: StoryChapter = {
      id: `ch-${Date.now()}`,
      title: `Chapter ${nextNum}: New Scene`,
      blocks: [
        {
          id: `blk-${Date.now()}-1`,
          speakerId: 'tunde',
          text: 'The drums fell quiet as the archive doors opened. [pause] Everyone leaned closer.',
        },
      ],
    }
    const nextProject = {
      ...activeProject,
      chapters: [...activeProject.chapters, newChapter],
    }
    persistActiveProject(nextProject)
    setActiveChapterId(newChapter.id)
    setChaptersOpen(false)
    toast.success(`Added ${newChapter.title}`)
  }

  const synthesizeAndPlayChapter = async (saveToHistory: boolean) => {
    if (!activeProject || !activeChapter) return
    const chapterKey = `chapter-${activeChapter.id}`

    if (!saveToHistory && playingId === chapterKey) {
      stopPlayback()
      return
    }

    stopPlayback()
    const combinedText = activeChapter.blocks.map((b) => b.text.trim()).filter(Boolean).join('\n\n')
    if (!combinedText) {
      toast.error('Add dialogue to this chapter before generating audio.')
      return
    }

    const leadSpeaker = resolveSpeaker(activeChapter.blocks[0]?.speakerId || 'tunde')
    const controller = new AbortController()
    playbackAbortRef.current = controller

    if (saveToHistory) setGeneratingChapter(true)
    else setLoadingAudioId(chapterKey)

    try {
      const result = await synthesizeViaFishAudio(
        combinedText.slice(0, 3800),
        leadSpeaker.referenceId,
        controller.signal
      )
      if (!result || controller.signal.aborted) return

      setLastGeneratedUrl(result.url)

      if (saveToHistory) {
        const takeId = `story-gen-${Date.now()}`
        const newTake = {
          id: takeId,
          title: `${activeProject.title} · ${activeChapter.title}`,
          audioUrl: result.url,
          createdAt: formatShortTimestamp(Date.now()),
          model: result.usedModel.toUpperCase(),
        }
        setChapterTakes((prev) => [newTake, ...prev])

        onGenerationSaved({
          id: takeId,
          type: 'tts',
          source: 'studio',
          text: combinedText.slice(0, 260),
          voiceId: leadSpeaker.id,
          voiceName: `${activeProject.title} (${leadSpeaker.name})`,
          voiceAvatar: leadSpeaker.avatar,
          model: result.usedModel.toUpperCase(),
          format: 'mp3',
          provider: 'pictura-voice',
          audioUrl: result.url,
          createdAt: formatShortTimestamp(Date.now()),
          timestamp: Date.now(),
          savedToAssets: false,
        })
        toast.success(`Generated "${activeChapter.title}" with ${result.usedModel.toUpperCase()}`)
      }

      setLoadingAudioId(null)
      await playUrl(chapterKey, result.url)
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        toast.error('Failed to synthesize chapter audio.')
      }
    } finally {
      setGeneratingChapter(false)
      setLoadingAudioId(null)
    }
  }

  const handleDownloadChapter = async () => {
    if (!activeProject || !activeChapter) return
    let url = lastGeneratedUrl
    if (!url) {
      toast.info('Generating chapter audio for download...')
      const combinedText = activeChapter.blocks.map((b) => b.text.trim()).filter(Boolean).join('\n\n')
      const leadSpeaker = resolveSpeaker(activeChapter.blocks[0]?.speakerId || 'tunde')
      setGeneratingChapter(true)
      try {
        const result = await synthesizeViaFishAudio(combinedText.slice(0, 3800), leadSpeaker.referenceId)
        if (!result) return
        url = result.url
        setLastGeneratedUrl(url)
      } finally {
        setGeneratingChapter(false)
      }
    }
    const a = document.createElement('a')
    a.href = url
    const slug = `${activeProject.title}-${activeChapter.title}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
    a.download = `pictura-${slug}.mp3`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    toast.success('Downloading chapter MP3')
  }

  const handleShareChapter = async () => {
    if (!activeProject || !activeChapter) return
    const shareText = `${activeProject.title} — ${activeChapter.title} (Pictura Audiobooks)`
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: activeProject.title, text: shareText, url: window.location.href })
        return
      } catch {
        // Fallback to clipboard
      }
    }
    navigator.clipboard?.writeText(`${shareText} · ${window.location.href}`).catch(() => {})
    toast.success('Story Studio link copied')
  }

  // ============================================================================
  // VIEW 1: STORY STUDIO EDITOR (Warm Light Pictura Canvas — Wide & Clean)
  // ============================================================================
  if (activeProject && activeChapter) {
    const chapterKey = `chapter-${activeChapter.id}`
    const isChapterPlaying = playingId === chapterKey
    const isChapterLoading = loadingAudioId === chapterKey

    return (
      <div className="voice-story w-full pb-28 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopPlayback()
              setActiveProject(null)
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>All Audiobooks</span>
          </button>
          <span className="text-xs font-medium text-muted-foreground truncate">
            {activeProject.category} · {activeProject.chapters.length}{' '}
            {activeProject.chapters.length === 1 ? 'chapter' : 'chapters'}
          </span>
        </div>

        <div className="voice-surface relative rounded-[26px] bg-card text-foreground overflow-hidden">
          {/* Top Chapter Toolbar */}
          <div className="voice-chapter-toolbar flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-4 border-b border-border">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  setChaptersOpen((prev) => !prev)
                  setSettingsOpen(false)
                  setHistoryOpen(false)
                }}
                aria-label="Open chapters list"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  chaptersOpen
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                <List className="h-5 w-5" />
              </button>
              <span className="h-5 w-px bg-border shrink-0" />
              <input
                type="text"
                aria-label="Chapter title"
                value={activeChapter.title}
                onChange={(e) =>
                  updateActiveChapter((ch) => ({ ...ch, title: e.target.value }))
                }
                className="min-w-0 flex-1 bg-transparent text-sm sm:text-base font-semibold text-foreground focus:outline-none truncate"
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={isChapterLoading || generatingChapter}
                onClick={() => synthesizeAndPlayChapter(false)}
                aria-label={isChapterPlaying ? 'Pause chapter preview' : 'Play chapter preview'}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                  isChapterPlaying
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground hover:border-primary'
                }`}
              >
                {isChapterLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isChapterPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen((prev) => !prev)
                  setHistoryOpen(false)
                  setChaptersOpen(false)
                }}
                aria-label="Chapter voice settings"
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                  settingsOpen
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-background text-foreground hover:border-primary'
                }`}
              >
                <Settings className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleShareChapter}
                aria-label="Share story link"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary transition-colors"
              >
                <Link2 className="h-5 w-5" />
              </button>
              <button
                type="button"
                disabled={generatingChapter}
                onClick={handleDownloadChapter}
                aria-label="Download chapter audio"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary disabled:opacity-50 transition-colors"
              >
                <Download className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Expandable Chapters Drawer */}
          {chaptersOpen && (
            <div className="border-b border-border bg-secondary/45 px-4 sm:px-6 py-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Chapters
                </p>
                <button
                  type="button"
                  onClick={handleAddChapter}
                  className="inline-flex items-center gap-1 rounded-full bg-foreground px-3.5 py-1 text-[11px] font-semibold text-background hover:bg-primary transition-colors"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Chapter</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeProject.chapters.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      stopPlayback()
                      setActiveChapterId(ch.id)
                      setChaptersOpen(false)
                    }}
                    className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                      ch.id === activeChapter.id
                        ? 'bg-card text-foreground border border-primary/60 '
                        : 'text-muted-foreground hover:bg-card/70 hover:text-foreground border border-transparent'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {ch.title}
                    </span>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {ch.blocks.length} lines
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Voice Engine Settings Drawer */}
          {settingsOpen && (
            <div className="border-b border-border bg-secondary/45 px-4 sm:px-6 py-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-foreground">Voice Engine Settings</p>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Close voice settings"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground block">Voice Model</span>
                  <div className="flex gap-1.5">
                    {STORY_MODELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setStoryModel(m.id)}
                        className={`flex-1 rounded-full py-1.5 text-xs font-medium transition-colors ${
                          storyModel === m.id
                            ? 'bg-foreground text-background font-semibold'
                            : 'border border-border bg-card text-foreground hover:border-primary'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="space-y-1.5 block">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Narration Speed</span>
                    <span className="font-mono text-primary font-semibold">{narrationSpeed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={narrationSpeed}
                    onChange={(e) => setNarrationSpeed(Number(e.target.value))}
                    className="w-full accent-[#C87941]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Takes History Drawer */}
          {historyOpen && (
            <div className="border-b border-border bg-secondary/45 px-4 sm:px-6 py-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-foreground">Chapter Takes</p>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Close chapter takes"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {chapterTakes.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No generated takes yet. Press Generate below to synthesize this chapter with Fish Audio.
                </p>
              ) : (
                <div className="space-y-2">
                  {chapterTakes.map((take) => (
                    <div
                      key={take.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{take.title}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {take.createdAt} · {take.model}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => playUrl(`take-${take.id}`, take.audioUrl)}
                          aria-label="Play take"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                        </button>
                        <a
                          href={take.audioUrl}
                          download={`${take.id}.mp3`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                          aria-label="Download take"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Multi-Speaker Script Canvas */}
          <div className="px-4 sm:px-8 py-6 sm:py-8 space-y-6 min-h-[380px]">
            {activeChapter.blocks.map((block, index) => {
              const speaker = resolveSpeaker(block.speakerId)
              const prevBlock = index > 0 ? activeChapter.blocks[index - 1] : null
              const showAvatar = !prevBlock || prevBlock.speakerId !== block.speakerId
              const isEditing = editingBlockId === block.id

              return (
                <div key={block.id} className="flex items-start gap-3.5 sm:gap-4 group">
                  <div className="relative w-10 shrink-0 pt-0.5">
                    {showAvatar ? (
                      <button
                        type="button"
                        onClick={() =>
                          setSpeakerPickerBlockId(
                            speakerPickerBlockId === block.id ? null : block.id
                          )
                        }
                        title={`${speaker.name} — tap to switch narrator`}
                        aria-label={`Switch speaker for block ${index + 1}, currently ${speaker.name}`}
                        className="relative h-10 w-10 rounded-full overflow-hidden outline-2 outline-primary/60 hover:outline-primary transition-all"
                      >
                        <img
                          src={speaker.avatar}
                          alt={speaker.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setSpeakerPickerBlockId(
                            speakerPickerBlockId === block.id ? null : block.id
                          )
                        }
                        aria-label={`Assign different speaker for block ${index + 1}`}
                        className="h-10 w-10 rounded-full border border-dashed border-border text-muted-foreground opacity-60 sm:opacity-0 group-hover:opacity-100 hover:border-primary hover:text-primary flex items-center justify-center transition-all"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {speakerPickerBlockId === block.id && (
                      <div className="absolute left-0 top-12 z-30 w-64 max-h-72 overflow-y-auto rounded-2xl border border-border bg-card p-2 space-y-1">
                        <div className="flex items-center justify-between px-2.5 py-1">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Choose Narrator
                          </p>
                          <button
                            type="button"
                            onClick={() => setSpeakerPickerBlockId(null)}
                            aria-label="Close narrator picker"
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {speakerOptions.map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => handleChangeBlockSpeaker(block.id, sp.id)}
                            className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left transition-colors ${
                              sp.id === block.speakerId
                                ? 'bg-primary/12 text-foreground'
                                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                            }`}
                          >
                            <img
                              src={sp.avatar}
                              alt={sp.name}
                              referrerPolicy="no-referrer"
                              className="h-7 w-7 rounded-full object-cover object-top shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-foreground truncate">{sp.name}</p>
                              <p className="text-[10px] text-muted-foreground truncate">{sp.accentNote}</p>
                            </div>
                            {sp.id === block.speakerId && (
                              <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    {showAvatar && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-primary">
                          {speaker.name}
                        </span>
                        <span className="hidden sm:inline text-xs text-muted-foreground">{speaker.accentNote}</span>
                      </div>
                    )}

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          value={block.text}
                          onChange={(e) => handleUpdateBlockText(block.id, e.target.value)}
                          rows={4}
                          className="w-full rounded-2xl border border-primary/60 bg-background px-4 py-3 text-[15px] leading-relaxed text-foreground focus:outline-none focus:border-primary"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteBlock(block.id)}
                            className="inline-flex items-center gap-1 text-xs text-destructive hover:opacity-80"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove block</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBlockId(null)}
                            className="rounded-full bg-foreground px-4 py-1 text-xs font-semibold text-background hover:bg-primary transition-colors"
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setEditingBlockId(block.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setEditingBlockId(block.id)
                          }
                        }}
                        className="rounded-2xl px-2.5 py-1.5 -mx-2.5 hover:bg-secondary/60 transition-colors cursor-text"
                      >
                        <FormattedScriptPreview text={block.text} />
                      </div>
                    )}
                  </div>
                </div>
              )
            })}

            <div className="pl-14 pt-1">
              <button
                type="button"
                onClick={handleAddBlock}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-4 py-1.5 text-xs font-medium text-muted-foreground hover:border-primary hover:text-foreground transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add speaker block</span>
              </button>
            </div>
          </div>

          {/* Live Seekable Playback Bar */}
          {isChapterPlaying && (
            <div className="px-5 py-3 border-t border-border bg-secondary/50 flex items-center gap-3">
              <Volume2 className="h-4 w-4 text-primary shrink-0" />
              <input
                type="range"
                aria-label="Seek chapter audio"
                min={0}
                max={Math.max(1, audioDuration)}
                step={0.1}
                value={audioCurrentTime}
                onChange={handleSeek}
                className="flex-1 accent-[#C87941]"
              />
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {formatClock(audioCurrentTime)} / {formatClock(audioDuration)}
              </span>
            </div>
          )}
        </div>

        {/* Expressive Tags Popover */}
        {tagsPopoverOpen && (
          <VoiceSheet open onClose={() => setTagsPopoverOpen(false)} title="Insert expressive cue"
            className="sm:max-w-lg p-4 space-y-2.5 overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">Insert Expressive Cue</p>
              <button
                type="button"
                onClick={() => setTagsPopoverOpen(false)}
                aria-label="Close expressive cues"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {EXPRESSIVE_TAGS.map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => handleInsertTag(item.tag)}
                  className="text-left rounded-xl border border-border bg-background px-3 py-2 hover:border-primary transition-colors"
                >
                  <p className="font-mono text-xs font-semibold text-primary">{item.tag}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{item.desc}</p>
                </button>
              ))}
            </div>
          </VoiceSheet>
        )}

        {/* Bottom Floating Story Studio Toolbar (Warm Light Pill Bar) */}
        <div className="voice-story-toolbar sticky bottom-3 z-20 flex items-center justify-between gap-1.5 rounded-full border border-border bg-card/95 backdrop-blur-md px-2.5 sm:px-3.5 py-2">
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setTagsPopoverOpen((prev) => !prev)}
              className={`inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-full border px-3 sm:px-4 text-xs sm:text-sm font-medium transition-colors shrink-0 ${
                tagsPopoverOpen
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-background text-foreground hover:border-primary'
              }`}
            >
              <span>Tags</span>
            </button>

            <button
              type="button"
              onClick={() => setTagsPopoverOpen((prev) => !prev)}
              aria-label="Add emotion"
              aria-expanded={tagsPopoverOpen}
              title="Add an emotion or delivery cue"
              className="voice-story-tool flex shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary hover:text-primary transition-colors"
            >
              <EmotionIcon className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleAutoPausePass}
              aria-label="Insert natural pauses"
              title="Insert natural [pause] cues"
              className="voice-story-tool flex shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary hover:text-primary transition-colors"
            >
              <PauseCircleIcon className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsOpen((prev) => !prev)
                setHistoryOpen(false)
                setChaptersOpen(false)
              }}
              aria-label="Voice engine settings"
              className="voice-story-tool flex shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary transition-colors"
            >
              <SlidersHorizontal className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setHistoryOpen((prev) => !prev)
                setSettingsOpen(false)
                setChaptersOpen(false)
              }}
              aria-label="Chapter generation history"
              className="voice-story-tool flex shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary transition-colors"
            >
              <History className="h-5 w-5" />
            </button>
          </div>

          <button
            type="button"
            disabled={generatingChapter}
            onClick={() => synthesizeAndPlayChapter(true)}
            aria-label={generatingChapter ? 'Generating chapter audio' : 'Generate chapter audio'}
            className="voice-story-generate inline-flex h-10 min-w-0 items-center gap-2 rounded-full bg-foreground px-4 sm:px-5 text-sm font-medium text-background hover:bg-primary disabled:opacity-60 transition-colors"
          >
            {generatingChapter ? (
              <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin" />
            ) : (
              <GenerateIcon className="h-5 w-5 shrink-0" />
            )}
            <span className="voice-ellipsis">{generatingChapter ? 'Generating...' : 'Generate'}</span>
          </button>
        </div>
      </div>
    )
  }

  // ============================================================================
  // VIEW 2: AUDIOBOOKS HUB (Warm Light Pictura Canvas + Wide Responsive Grid)
  // ============================================================================
  const selectedSampleKey = `sample-${selectedSample.id}`
  const isSelectedSamplePlaying = playingId === selectedSampleKey
  const isSelectedSampleLoading = loadingAudioId === selectedSampleKey

  return (
    <div className="voice-audiobooks w-full space-y-5">
      <div className="voice-surface rounded-[26px] bg-card text-foreground p-4 sm:p-7 space-y-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              Your audio jobs
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Audiobooks, podcasts, lessons &amp; multi-speaker narration
            </p>
          </div>

          <div className="voice-job-controls w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs"
                className="w-full h-11 rounded-full border border-border bg-background pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
              />
            </div>

            <button
              type="button"
              onClick={handleCreateNewProject}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:bg-primary transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>New job</span>
            </button>
          </div>
        </div>

        {/* User Created Projects */}
        {filteredProjects.length > 0 && (
          <div className="space-y-3 pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Saved jobs
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background p-4 hover:border-primary transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenTemplateOrProject(proj)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center -space-x-2 shrink-0">
                      {proj.speakers.slice(0, 2).map((sp) => (
                        <img
                          key={sp.id}
                          src={sp.avatar}
                          alt={sp.name}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-full object-cover object-top outline-2 outline-background"
                        />
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate">{proj.title}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {proj.chapters.length} chapters · {proj.updatedAt || 'Saved'}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDeleteUserProject(proj.id)}
                      aria-label={`Delete ${proj.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenTemplateOrProject(proj)}
                      aria-label={`Open ${proj.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background hover:bg-primary transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Start Panel — Flat copper-tinted quick start */}
        <div
          className="voice-quick-start rounded-[24px] border border-border p-3 sm:p-7 space-y-5"
          style={{ background: "var(--secondary)" }}
        >
          <div className="space-y-1.5">
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Quick Start
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {userProjects.length === 0
                ? "You don't have any audio jobs yet. Listen to an original African sample or start with a template!"
                : 'Switch between original African studio samples to listen or open any template in Story Studio.'}
            </p>
          </div>

          {/* Interactive Original African Audio Samples Switcher (100% Real Fish Audio TTS) */}
          <details className="voice-sample-library rounded-2xl border border-border bg-card p-4">
            <summary className="cursor-pointer text-sm font-medium text-foreground">Listen to original African samples</summary>
          <div className="pt-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AudioLines className="h-4 w-4 text-primary" />
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Original African Samples
                </span>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground whitespace-nowrap shrink-0">
                {isSelectedSamplePlaying && audioDuration > 0
                  ? `${formatClock(audioCurrentTime)} / ${formatClock(audioDuration)}`
                  : selectedSample.durationLabel}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {AFRICAN_STORY_TEMPLATES.map((sample) => {
                const active = sample.id === selectedSample.id
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      setSelectedSampleId(sample.id)
                      if (playingId && playingId !== `sample-${sample.id}`) {
                        void handlePlayTemplateSample(sample)
                      }
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-foreground text-background font-semibold'
                        : 'border border-border bg-background text-foreground hover:border-primary'
                    }`}
                  >
                    {sample.title}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isSelectedSampleLoading}
                onClick={() => handlePlayTemplateSample(selectedSample)}
                aria-label={
                  isSelectedSamplePlaying
                    ? `Pause ${selectedSample.title}`
                    : `Listen to ${selectedSample.title}`
                }
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background hover:bg-primary disabled:opacity-60 transition-colors"
              >
                {isSelectedSampleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isSelectedSamplePlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                )}
              </button>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-foreground break-words">
                    {selectedSample.title}
                  </p>
                  <span className="text-[11px] font-medium text-primary shrink-0">
                    {isSelectedSampleLoading
                      ? 'Synthesizing...'
                      : selectedSample.speakers[0]?.name}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Sample playback progress"
                  min={0}
                  max={Math.max(1, audioDuration)}
                  step={0.1}
                  value={isSelectedSamplePlaying ? audioCurrentTime : 0}
                  onChange={handleSeek}
                  disabled={!isSelectedSamplePlaying}
                  className="w-full h-1.5 accent-[#C87941] cursor-pointer disabled:opacity-45"
                />
              </div>
            </div>
          </div>
          </details>

          {/* Official Template Cards (Wide 2-Column Grid on Desktop) */}
          {filteredTemplates.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-center space-y-2.5">
              <p className="text-sm text-muted-foreground">No jobs or templates match &ldquo;{searchQuery}&rdquo;.</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="rounded-full border border-border bg-background px-4 py-1.5 text-xs font-medium text-foreground hover:border-primary"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
              {filteredTemplates.map((template) => {
                const rowKey = `sample-${template.id}`
                const isRowPlaying = playingId === rowKey
                const isRowLoading = loadingAudioId === rowKey

                return (
                  <div
                    key={template.id}
                    className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3 hover:border-primary transition-colors flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleOpenTemplateOrProject(template)}
                          className="voice-template-title flex flex-col sm:flex-row items-start sm:items-center gap-2.5 min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center -space-x-2 shrink-0">
                            {template.speakers.map((sp) => (
                              <img
                                key={sp.id}
                                src={sp.avatar}
                                alt={sp.name}
                                referrerPolicy="no-referrer"
                                className="h-8 w-8 rounded-full object-cover object-top outline-2 outline-card"
                              />
                            ))}
                          </div>
                          <h4 className="text-sm sm:text-base font-semibold text-foreground break-words">
                            {template.title}
                          </h4>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenTemplateOrProject(template)}
                          aria-label={`Open ${template.title} in Story Studio`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background hover:bg-primary transition-colors"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-xs font-medium text-primary break-words basis-full sm:basis-auto sm:flex-1">
                          {template.badge} · {template.category}
                        </p>
                        <button
                          type="button"
                          disabled={isRowLoading}
                          onClick={() => handlePlayTemplateSample(template)}
                          aria-label={
                            isRowPlaying
                              ? `Pause sample ${template.title}`
                              : `Listen to sample ${template.title}`
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors shrink-0 ${
                            isRowPlaying
                              ? 'bg-primary text-primary-foreground'
                              : 'border border-border bg-secondary/70 text-foreground hover:border-primary'
                          }`}
                        >
                          {isRowLoading ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" />
                              <span>Loading</span>
                            </>
                          ) : isRowPlaying ? (
                            <>
                              <Pause className="h-3 w-3" />
                              <span>Playing</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3 fill-current" />
                              <span>Listen</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                      {template.excerpt}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
