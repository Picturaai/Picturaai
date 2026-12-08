'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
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
  Sparkles,
  Tag,
  Trash2,
  Volume2,
  AudioLines,
  Check,
  X,
  UserPlus,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  AFRICAN_STORY_SPEAKERS,
  AFRICAN_STORY_TEMPLATES,
  createBlankStoryProject,
  renderAfricanSampleWav,
  searchStoryProjectsAndTemplates,
  stripStoryTagsForSpeech,
  type AfricanStoryTemplate,
  type StoryBlock,
  type StoryChapter,
  type StorySpeaker,
} from '@/lib/african-story-samples'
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

const ALL_SPEAKERS = Object.values(AFRICAN_STORY_SPEAKERS)

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s < 10 ? '0' : ''}${s}`
}

/**
 * Renders script prose with inline styled `[pause]`, `[soft]`, `[whisper]`, etc. badges
 * matching Screenshot 3's crisp editorial look.
 */
function FormattedScriptPreview({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g)
  return (
    <p className="text-[15px] sm:text-base leading-[1.7] text-[#F5EFE8] whitespace-pre-wrap">
      {parts.map((part, i) => {
        if (/^\[[^\]]+\]$/.test(part)) {
          return (
            <span
              key={i}
              className="inline-flex items-center mx-0.5 rounded-md bg-[#2A211C] border border-[#3E3028] px-1.5 py-0.5 font-mono text-xs text-[#E4A876] align-baseline"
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
  userProjects: AfricanStoryTemplate[]
  onUpdateProjects: (next: AfricanStoryTemplate[]) => void
  onActiveProjectTitleChange?: (title: string | null) => void
  onGenerationSaved: (item: StudioGenerationItem) => void
  isAuthenticated: boolean
  onRequireAuth: () => void
}

export function VoiceAudiobooksStudio({
  userProjects,
  onUpdateProjects,
  onActiveProjectTitleChange,
  onGenerationSaved,
}: VoiceAudiobooksStudioProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeProject, setActiveProject] = useState<AfricanStoryTemplate | null>(null)
  const [activeChapterId, setActiveChapterId] = useState<string>('')
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)
  const [speakerPickerBlockId, setSpeakerPickerBlockId] = useState<string | null>(null)

  // Sample switcher & real audio playback state (for Audiobooks Hub)
  const [selectedSampleId, setSelectedSampleId] = useState<string>(AFRICAN_STORY_TEMPLATES[0].id)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [audioCurrentTime, setAudioCurrentTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(8)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const activeObjectUrlRef = useRef<string | null>(null)

  // Story Studio Editor drawers & popovers
  const [chaptersOpen, setChaptersOpen] = useState(false)
  const [tagsPopoverOpen, setTagsPopoverOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [narrationSpeed, setNarrationSpeed] = useState(1.0)
  const [ambientMix, setAmbientMix] = useState(0.55)
  const [chapterTakes, setChapterTakes] = useState<
    Array<{ id: string; title: string; audioUrl: string; createdAt: string; duration: string }>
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

  useEffect(() => {
    onActiveProjectTitleChange?.(activeProject ? activeProject.shortTitle : null)
    return () => {
      onActiveProjectTitleChange?.(null)
    }
  }, [activeProject, onActiveProjectTitleChange])

  // Cleanup audio and speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current)
        activeObjectUrlRef.current = null
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setPlayingId(null)
  }

  const speakSegments = (segments: Array<{ text: string; speaker: StorySpeaker }>) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      segments.forEach((seg) => {
        const clean = stripStoryTagsForSpeech(seg.text)
        if (!clean) return
        const utter = new SpeechSynthesisUtterance(clean)
        utter.pitch = seg.speaker.pitch
        utter.rate = Math.min(1.5, Math.max(0.7, seg.speaker.rate * narrationSpeed))
        window.speechSynthesis.speak(utter)
      })
    } catch {
      // Speech synthesis is optional in headless browsers; WAV underscore still plays cleanly.
    }
  }

  const playAfricanAudio = async (
    id: string,
    soundscape: AfricanStoryTemplate['soundscape'],
    segments: Array<{ text: string; speaker: StorySpeaker }>,
    durationSec = 9
  ): Promise<string> => {
    if (playingId === id) {
      stopPlayback()
      return activeObjectUrlRef.current || ''
    }

    stopPlayback()

    const wavBytes = renderAfricanSampleWav(soundscape, durationSec, 22050)
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' })
    const url = URL.createObjectURL(blob)

    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current)
    }
    activeObjectUrlRef.current = url

    const audio = new Audio(url)
    audio.volume = Math.max(0.15, Math.min(1, ambientMix))
    audioRef.current = audio

    setAudioDuration(durationSec)
    setAudioCurrentTime(0)
    setPlayingId(id)

    audio.ontimeupdate = () => {
      setAudioCurrentTime(audio.currentTime)
    }
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setAudioDuration(audio.duration)
      }
    }
    audio.onended = () => {
      setPlayingId(null)
      setAudioCurrentTime(0)
    }
    audio.onerror = () => {
      setPlayingId(null)
    }

    speakSegments(segments)

    try {
      await audio.play()
    } catch {
      // Autoplay policies or headless audio drivers can reject; state stays clean without console noise.
    }

    return url
  }

  const handlePlayTemplateSample = (template: AfricanStoryTemplate) => {
    setSelectedSampleId(template.id)
    const firstSpeaker = template.speakers[0] || AFRICAN_STORY_SPEAKERS.tunde
    void playAfricanAudio(
      `sample-${template.id}`,
      template.soundscape,
      [{ text: template.sampleNarration, speaker: firstSpeaker }],
      9
    )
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
      badge: 'My Project',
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

  const handleChangeBlockSpeaker = (blockId: string, speakerId: string) => {
    updateActiveChapter((ch) => ({
      ...ch,
      blocks: ch.blocks.map((b) => (b.id === blockId ? { ...b, speakerId } : b)),
    }))
    setSpeakerPickerBlockId(null)
    toast.success(`Speaker set to ${AFRICAN_STORY_SPEAKERS[speakerId]?.name || 'Narrator'}`)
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
    toast.success('Added natural [pause] cues across chapter beats')
  }

  const handleAddBlock = () => {
    if (!activeChapter) return
    const lastSpeakerId = activeChapter.blocks[activeChapter.blocks.length - 1]?.speakerId
    const nextSpeaker =
      ALL_SPEAKERS.find((s) => s.id !== lastSpeakerId) || AFRICAN_STORY_SPEAKERS.zainab
    const newBlock: StoryBlock = {
      id: `blk-${Date.now()}`,
      speakerId: nextSpeaker.id,
      text: '[soft] Continue the dialogue here...',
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
          text: 'The drums fell quiet as the doors of the archive opened. [pause] Everyone leaned closer.',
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

  const handlePlayChapter = async () => {
    if (!activeProject || !activeChapter) return
    const segments = activeChapter.blocks.map((b) => ({
      text: b.text,
      speaker: AFRICAN_STORY_SPEAKERS[b.speakerId] || AFRICAN_STORY_SPEAKERS.tunde,
    }))
    await playAfricanAudio(`chapter-${activeChapter.id}`, activeProject.soundscape, segments, 11)
  }

  const handleGenerateChapter = async () => {
    if (!activeProject || !activeChapter) return
    setGeneratingChapter(true)
    try {
      const wavBytes = renderAfricanSampleWav(activeProject.soundscape, 11, 22050)
      const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' })
      const url = URL.createObjectURL(blob)
      setLastGeneratedUrl(url)

      const firstSpeaker =
        AFRICAN_STORY_SPEAKERS[activeChapter.blocks[0]?.speakerId] || AFRICAN_STORY_SPEAKERS.tunde
      const combinedText = activeChapter.blocks.map((b) => b.text).join(' ')
      const takeId = `story-gen-${Date.now()}`

      const newTake = {
        id: takeId,
        title: `${activeProject.title} · ${activeChapter.title}`,
        audioUrl: url,
        createdAt: formatShortTimestamp(Date.now()),
        duration: '0:11',
      }
      setChapterTakes((prev) => [newTake, ...prev])

      onGenerationSaved({
        id: takeId,
        type: 'tts',
        source: 'studio',
        text: combinedText.slice(0, 260),
        voiceId: firstSpeaker.id,
        voiceName: `${activeProject.title} (${firstSpeaker.name})`,
        voiceAvatar: firstSpeaker.avatar,
        model: 'Pictura Story S3',
        format: 'wav',
        provider: 'pictura-voice',
        audioUrl: url,
        createdAt: formatShortTimestamp(Date.now()),
        timestamp: Date.now(),
        savedToAssets: false,
      })

      // Also play the newly rendered chapter audio + speech
      await handlePlayChapter()
      toast.success(`Generated "${activeChapter.title}" — ready to play & download`)
    } finally {
      setGeneratingChapter(false)
    }
  }

  const handleDownloadChapter = () => {
    if (!activeProject || !activeChapter) return
    let url = lastGeneratedUrl
    let shouldRevoke = false
    if (!url) {
      const wavBytes = renderAfricanSampleWav(activeProject.soundscape, 11, 22050)
      url = URL.createObjectURL(new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' }))
      shouldRevoke = true
    }
    const a = document.createElement('a')
    a.href = url
    const slug = `${activeProject.title}-${activeChapter.title}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
    a.download = `pictura-${slug}.wav`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    if (shouldRevoke) setTimeout(() => URL.revokeObjectURL(url!), 1500)
    toast.success('Downloading chapter WAV')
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
  // VIEW 1: STORY STUDIO EDITOR (Matches Screenshot 3 in Pictura dark espresso & terracotta)
  // ============================================================================
  if (activeProject && activeChapter) {
    const isChapterPlaying = playingId === `chapter-${activeChapter.id}`

    return (
      <div className="max-w-2xl mx-auto w-full pb-28 space-y-3">
        {/* Compact Back Row */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopPlayback()
              setActiveProject(null)
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>All Audiobooks</span>
          </button>
          <span className="text-xs font-medium text-muted-foreground truncate">
            {activeProject.category} · {activeProject.chapters.length}{' '}
            {activeProject.chapters.length === 1 ? 'chapter' : 'chapters'}
          </span>
        </div>

        {/* Main Story Studio Dark Card (Exact structure of Screenshot 3) */}
        <div className="relative rounded-[26px] border border-[#2E241E] bg-[#161210] text-[#FAF6F0] shadow-xl overflow-hidden">
          {/* Top Chapter Toolbar */}
          <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-[#2A201B]">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setChaptersOpen((prev) => !prev)}
                aria-label="Open chapters list"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  chaptersOpen
                    ? 'border-[#C87941] bg-[#C87941]/15 text-[#E8A977]'
                    : 'border-[#2E241E] bg-[#1F1916] text-[#D8CCC0] hover:border-[#C87941]/60'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
              <span className="h-5 w-px bg-[#2E241E] shrink-0" />
              <input
                type="text"
                aria-label="Chapter title"
                value={activeChapter.title}
                onChange={(e) =>
                  updateActiveChapter((ch) => ({ ...ch, title: e.target.value }))
                }
                className="min-w-0 flex-1 bg-transparent text-sm sm:text-base font-semibold text-[#FAF6F0] focus:outline-none truncate"
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen((prev) => !prev)
                  setHistoryOpen(false)
                }}
                aria-label="Chapter voice settings"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E241E] bg-[#1E1815] text-[#DFD3C6] hover:border-[#C87941] hover:text-[#FAF6F0] transition-colors"
              >
                <Settings className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleShareChapter}
                aria-label="Share story link"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E241E] bg-[#1E1815] text-[#DFD3C6] hover:border-[#C87941] hover:text-[#FAF6F0] transition-colors"
              >
                <Link2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleDownloadChapter}
                aria-label="Download chapter audio"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E241E] bg-[#1E1815] text-[#DFD3C6] hover:border-[#C87941] hover:text-[#FAF6F0] transition-colors"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Expandable Chapters Drawer */}
          {chaptersOpen && (
            <div className="border-b border-[#2A201B] bg-[#1B1512] px-4 sm:px-5 py-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B6A79A]">
                  Chapters
                </p>
                <button
                  type="button"
                  onClick={handleAddChapter}
                  className="inline-flex items-center gap-1 rounded-full bg-[#C87941] px-3 py-1 text-[11px] font-semibold text-[#161210] hover:opacity-90"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Chapter</span>
                </button>
              </div>
              <div className="space-y-1.5">
                {activeProject.chapters.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      stopPlayback()
                      setActiveChapterId(ch.id)
                      setChaptersOpen(false)
                    }}
                    className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                      ch.id === activeChapter.id
                        ? 'bg-[#2B221D] text-[#FAF6F0] border border-[#C87941]/50'
                        : 'text-[#C2B4A6] hover:bg-[#241C18]'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {ch.title}
                    </span>
                    <span className="text-[11px] text-[#9A8B7D] shrink-0">
                      {ch.blocks.length} lines
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional Settings Drawer */}
          {settingsOpen && (
            <div className="border-b border-[#2A201B] bg-[#1B1512] px-4 sm:px-5 py-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#FAF6F0]">Narration &amp; Studio Mix</p>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="text-[#9A8B7D] hover:text-[#FAF6F0]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 block">
                  <div className="flex justify-between text-xs text-[#C8B9AB]">
                    <span>Narration Speed</span>
                    <span className="font-mono text-[#E8A977]">{narrationSpeed.toFixed(2)}x</span>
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
                <label className="space-y-1.5 block">
                  <div className="flex justify-between text-xs text-[#C8B9AB]">
                    <span>Acoustic Bed Level</span>
                    <span className="font-mono text-[#E8A977]">{Math.round(ambientMix * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={ambientMix}
                    onChange={(e) => setAmbientMix(Number(e.target.value))}
                    className="w-full accent-[#C87941]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Optional Takes History Drawer */}
          {historyOpen && (
            <div className="border-b border-[#2A201B] bg-[#1B1512] px-4 sm:px-5 py-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#FAF6F0]">Chapter Takes</p>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  className="text-[#9A8B7D] hover:text-[#FAF6F0]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {chapterTakes.length === 0 ? (
                <p className="text-xs text-[#9A8B7D]">
                  No generated takes yet. Press Generate below to render this chapter.
                </p>
              ) : (
                <div className="space-y-2">
                  {chapterTakes.map((take) => (
                    <div
                      key={take.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#2E241E] bg-[#161210] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#FAF6F0] truncate">{take.title}</p>
                        <p className="text-[11px] text-[#9A8B7D]">
                          {take.createdAt} · {take.duration}
                        </p>
                      </div>
                      <a
                        href={take.audioUrl}
                        download={`${take.id}.wav`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#2A201A] text-[#E8A977] hover:bg-[#C87941] hover:text-[#161210] transition-colors"
                        aria-label="Download take"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Multi-Speaker Script Canvas (Matches Screenshot 3 layout with circular speaker avatars on left) */}
          <div className="px-4 sm:px-6 py-5 sm:py-6 space-y-6 min-h-[380px]">
            {activeChapter.blocks.map((block, index) => {
              const speaker =
                AFRICAN_STORY_SPEAKERS[block.speakerId] || AFRICAN_STORY_SPEAKERS.tunde
              const prevBlock = index > 0 ? activeChapter.blocks[index - 1] : null
              const showAvatar = !prevBlock || prevBlock.speakerId !== block.speakerId
              const isEditing = editingBlockId === block.id

              return (
                <div key={block.id} className="flex items-start gap-3.5 sm:gap-4 group">
                  {/* Left Circular African Speaker Avatar */}
                  <div className="relative w-9 shrink-0 pt-0.5">
                    {showAvatar ? (
                      <button
                        type="button"
                        onClick={() =>
                          setSpeakerPickerBlockId(
                            speakerPickerBlockId === block.id ? null : block.id
                          )
                        }
                        title={`${speaker.name} — tap to switch speaker`}
                        aria-label={`Switch speaker for block ${index + 1}, currently ${speaker.name}`}
                        className="relative h-9 w-9 rounded-full overflow-hidden ring-2 ring-[#C87941]/70 hover:ring-[#C87941] transition-all"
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
                        className="h-9 w-9 rounded-full border border-dashed border-[#362A23] text-[#7E6E61] opacity-0 group-hover:opacity-100 hover:border-[#C87941] hover:text-[#E8A977] flex items-center justify-center transition-all"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {/* Inline Speaker Switcher Popover */}
                    {speakerPickerBlockId === block.id && (
                      <div className="absolute left-0 top-11 z-30 w-56 rounded-2xl border border-[#362B24] bg-[#1E1815] p-2 shadow-2xl space-y-1">
                        <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#A99A8C]">
                          Choose Narrator
                        </p>
                        {ALL_SPEAKERS.map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => handleChangeBlockSpeaker(block.id, sp.id)}
                            className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left transition-colors ${
                              sp.id === block.speakerId
                                ? 'bg-[#C87941]/20 text-[#FAF6F0]'
                                : 'text-[#D6C9BC] hover:bg-[#2A211C]'
                            }`}
                          >
                            <img
                              src={sp.avatar}
                              alt={sp.name}
                              referrerPolicy="no-referrer"
                              className="h-7 w-7 rounded-full object-cover object-top shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold truncate">{sp.name}</p>
                              <p className="text-[10px] text-[#A29385] truncate">{sp.accentNote}</p>
                            </div>
                            {sp.id === block.speakerId && (
                              <Check className="h-3.5 w-3.5 text-[#E8A977] shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Script Paragraph / Editor */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    {showAvatar && (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-[#E4A876]">
                          {speaker.name}
                        </span>
                        <span className="text-[10px] text-[#8E7F72]">{speaker.accentNote}</span>
                      </div>
                    )}

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          value={block.text}
                          onChange={(e) => handleUpdateBlockText(block.id, e.target.value)}
                          rows={4}
                          className="w-full rounded-2xl border border-[#C87941]/60 bg-[#1E1815] px-3.5 py-2.5 text-[15px] leading-relaxed text-[#FAF6F0] focus:outline-none focus:border-[#C87941]"
                        />
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-[#9E8F81]">
                            Use [pause], [soft], [whisper], or [dramatic] inline
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingBlockId(null)}
                            className="rounded-full bg-[#C87941] px-3 py-1 text-xs font-semibold text-[#161210]"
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
                        className="rounded-2xl px-2 py-1 -mx-2 hover:bg-[#1E1815]/80 transition-colors cursor-text"
                      >
                        <FormattedScriptPreview text={block.text} />
                      </div>
                    )}
                  </div>
                </div>
              )
            })}

            <div className="pl-12 pt-1">
              <button
                type="button"
                onClick={handleAddBlock}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#3A2E27] px-3.5 py-1.5 text-xs font-medium text-[#C5B6A8] hover:border-[#C87941] hover:text-[#FAF6F0] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add speaker block</span>
              </button>
            </div>
          </div>

          {/* Live Playback Progress Strip when playing */}
          {isChapterPlaying && (
            <div className="px-5 py-2.5 border-t border-[#2A201B] bg-[#1C1613] flex items-center gap-3">
              <Volume2 className="h-4 w-4 text-[#C87941] shrink-0 animate-pulse" />
              <div className="flex-1 h-1.5 rounded-full bg-[#2E241E] overflow-hidden">
                <div
                  className="h-full bg-[#C87941] rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, (audioCurrentTime / Math.max(1, audioDuration)) * 100)}%`,
                  }}
                />
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#C8B9AB]">
                {formatClock(audioCurrentTime)} / {formatClock(audioDuration)}
              </span>
            </div>
          )}
        </div>

        {/* Expressive Tags Popover above Bottom Toolbar */}
        {tagsPopoverOpen && (
          <div className="rounded-2xl border border-[#342922] bg-[#1A1512] p-3.5 shadow-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#FAF6F0]">Insert Expressive Cue</p>
              <button
                type="button"
                onClick={() => setTagsPopoverOpen(false)}
                className="text-[#9E8F81] hover:text-[#FAF6F0]"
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
                  className="text-left rounded-xl border border-[#2E241E] bg-[#221B17] px-3 py-2 hover:border-[#C87941] transition-colors"
                >
                  <p className="font-mono text-xs font-semibold text-[#E8A977]">{item.tag}</p>
                  <p className="text-[11px] text-[#B8A99B] mt-0.5">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Floating Story Studio Toolbar (Exact match to Screenshot 3) */}
        <div className="sticky bottom-3 z-20 flex items-center justify-between gap-1.5 rounded-full border border-[#332720] bg-[#161210]/95 backdrop-blur-md px-2 sm:px-2.5 py-1.5 sm:py-2 shadow-2xl">
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setTagsPopoverOpen((prev) => !prev)}
              className={`inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-full border px-3 sm:px-3.5 text-xs sm:text-sm font-medium transition-colors shrink-0 ${
                tagsPopoverOpen
                  ? 'border-[#C87941] bg-[#C87941]/20 text-[#FAF6F0]'
                  : 'border-[#332720] bg-[#1F1916] text-[#F2EAE1] hover:border-[#C87941]/60'
              }`}
            >
              <Tag className="h-3.5 w-3.5 text-[#E4A876] hidden sm:block" />
              <span>Tags</span>
            </button>

            <button
              type="button"
              onClick={handleAutoPausePass}
              aria-label="Auto insert dramatic pauses"
              title="Auto-insert natural [pause] cues"
              className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-[#332720] bg-[#1F1916] text-[#E6DBD0] hover:border-[#C87941] hover:text-[#FAF6F0] transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <button
              type="button"
              onClick={handlePlayChapter}
              aria-label={isChapterPlaying ? 'Pause chapter preview' : 'Play chapter preview'}
              className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
                isChapterPlaying
                  ? 'border-[#C87941] bg-[#C87941] text-[#161210]'
                  : 'border-[#332720] bg-[#1F1916] text-[#E6DBD0] hover:border-[#C87941]'
              }`}
            >
              {isChapterPlaying ? (
                <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              ) : (
                <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsOpen((prev) => !prev)
                setHistoryOpen(false)
              }}
              aria-label="Narration mix settings"
              className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-[#332720] bg-[#1F1916] text-[#E6DBD0] hover:border-[#C87941] transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setHistoryOpen((prev) => !prev)
                setSettingsOpen(false)
              }}
              aria-label="Chapter generation history"
              className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-[#332720] bg-[#1F1916] text-[#E6DBD0] hover:border-[#C87941] transition-colors"
            >
              <History className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={generatingChapter}
            onClick={handleGenerateChapter}
            className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-full bg-[#C87941] px-3.5 sm:px-5 text-xs sm:text-sm font-semibold text-[#161210] hover:bg-[#D6874E] disabled:opacity-60 transition-colors shrink-0"
          >
            <Play className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-current" />
            <span>{generatingChapter ? 'Saving...' : 'Generate'}</span>
          </button>
        </div>
      </div>
    )
  }

  // ============================================================================
  // VIEW 2: AUDIOBOOKS HUB (Matches Screenshot 4 + Interactive 4 African Samples Switcher)
  // ============================================================================
  const isSelectedSamplePlaying = playingId === `sample-${selectedSample.id}`

  return (
    <div className="max-w-2xl mx-auto w-full space-y-5">
      {/* Main Hub Card (Matching Screenshot 4's clean white-warm card -> upgraded with rich dark African accents) */}
      <div className="rounded-[26px] border border-[#2C221D] bg-[#161210] text-[#FAF6F0] p-5 sm:p-6 space-y-5 shadow-xl">
        {/* My Project Header */}
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#FAF6F0]">
            My Project
          </h2>
          <p className="text-xs sm:text-sm text-[#A99A8D]">
            Audiobooks, podcasts, lessons &amp; narration
          </p>
        </div>

        {/* Rounded Search Project Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9B8C7F]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Project"
            className="w-full h-11 rounded-full border border-[#322720] bg-[#1E1815] pl-11 pr-4 text-sm text-[#FAF6F0] placeholder:text-[#8E7F72] focus:outline-none focus:border-[#C87941]"
          />
        </div>

        {/* Right-aligned + New Project Pill Button (Exact Screenshot 4 placement) */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleCreateNewProject}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C87941] px-5 text-sm font-semibold text-[#161210] hover:bg-[#D6874E] transition-colors"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>New Project</span>
          </button>
        </div>

        {/* User Created Projects (when present) */}
        {filteredProjects.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B6A79A]">
              Saved Projects
            </p>
            <div className="space-y-2.5">
              {filteredProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#30251F] bg-[#1E1815] p-4 hover:border-[#C87941]/70 transition-colors"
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
                          className="h-9 w-9 rounded-full object-cover object-top ring-2 ring-[#1E1815]"
                        />
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#FAF6F0] truncate">{proj.title}</p>
                      <p className="text-xs text-[#A39487] truncate">
                        {proj.chapters.length} chapters · {proj.updatedAt || 'Saved'}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDeleteUserProject(proj.id)}
                      aria-label={`Delete ${proj.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#9B8C7F] hover:bg-[#2B211C] hover:text-[#E56B55] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenTemplateOrProject(proj)}
                      aria-label={`Open ${proj.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF6F0] text-[#161210] hover:bg-[#C87941] transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Start Rich Dark Textured Panel (Mirrors Screenshot 4 + Live 4-Sample Switcher) */}
        <div
          className="rounded-[24px] border border-[#342821] p-5 sm:p-6 space-y-5"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 12%, rgba(200,121,65,0.22), transparent 52%), radial-gradient(circle at 86% 85%, rgba(126,74,38,0.18), transparent 50%), linear-gradient(180deg, #211A16 0%, #191310 100%)',
          }}
        >
          <div className="space-y-1.5">
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#FAF6F0]">
              Quick Start
            </h3>
            <p className="text-sm text-[#C9BAAC] leading-relaxed">
              {userProjects.length === 0
                ? "You don't have any projects yet. Listen to an original African sample or start with a template!"
                : 'Switch between original African studio samples to listen or open any template in Story Studio.'}
            </p>
          </div>

          {/* Interactive Original African Audio Samples Switcher & Live Player */}
          <div className="rounded-2xl border border-[#3A2D25] bg-[#14100E]/90 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AudioLines className="h-4 w-4 text-[#C87941]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#E6B083]">
                  Original African Samples
                </span>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#A99A8D]">
                {isSelectedSamplePlaying
                  ? `${formatClock(audioCurrentTime)} / ${formatClock(audioDuration)}`
                  : selectedSample.durationLabel}
              </span>
            </div>

            {/* 4 Switchable Original Samples */}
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
                        handlePlayTemplateSample(sample)
                      }
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#C87941] text-[#161210] font-semibold'
                        : 'border border-[#332720] bg-[#1E1815] text-[#D8CBBF] hover:border-[#C87941]/60'
                    }`}
                  >
                    {sample.title}
                  </button>
                )
              })}
            </div>

            {/* Active Sample Mini Studio Player */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handlePlayTemplateSample(selectedSample)}
                aria-label={
                  isSelectedSamplePlaying
                    ? `Pause ${selectedSample.title}`
                    : `Listen to ${selectedSample.title}`
                }
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FAF6F0] text-[#161210] hover:bg-[#C87941] transition-colors"
              >
                {isSelectedSamplePlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                )}
              </button>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-[#FAF6F0] truncate">
                    {selectedSample.title}
                  </p>
                  <span className="text-[11px] text-[#C87941] shrink-0">
                    {selectedSample.speakers[0]?.name}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#2A201B] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#C87941] transition-all"
                    style={{
                      width: isSelectedSamplePlaying
                        ? `${Math.max(8, Math.min(100, (audioCurrentTime / Math.max(1, audioDuration)) * 100))}%`
                        : '0%',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Official Template Rows (Mirrors Screenshot 4's overlapping avatars, title, Official Template, excerpt, dark > circle) */}
          <div className="space-y-4 pt-1">
            {filteredTemplates.map((template) => {
              const isRowPlaying = playingId === `sample-${template.id}`
              return (
                <div
                  key={template.id}
                  className="rounded-2xl border border-[#342821] bg-[#181310]/85 p-4 space-y-2.5 hover:border-[#C87941]/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="flex items-center -space-x-2 shrink-0">
                        {template.speakers.map((sp) => (
                          <img
                            key={sp.id}
                            src={sp.avatar}
                            alt={sp.name}
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 rounded-full object-cover object-top ring-2 ring-[#181310]"
                          />
                        ))}
                      </div>
                      <h4 className="text-sm sm:text-base font-semibold text-[#FAF6F0] truncate">
                        {template.title}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenTemplateOrProject(template)}
                      aria-label={`Open ${template.title} in Story Studio`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FAF6F0] text-[#161210] hover:bg-[#C87941] transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[#C87941] truncate">
                      {template.badge} · {template.category}
                    </p>
                    <button
                      type="button"
                      onClick={() => handlePlayTemplateSample(template)}
                      aria-label={
                        isRowPlaying
                          ? `Pause sample ${template.title}`
                          : `Listen to sample ${template.title}`
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors shrink-0 ${
                        isRowPlaying
                          ? 'bg-[#C87941] text-[#161210]'
                          : 'border border-[#3A2E27] bg-[#221B17] text-[#E8DDD2] hover:border-[#C87941]'
                      }`}
                    >
                      {isRowPlaying ? (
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

                  <p className="text-xs sm:text-sm text-[#BFB1A3] leading-relaxed line-clamp-2">
                    {template.excerpt}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
