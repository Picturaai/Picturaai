'use client'

import React, { useState, useRef, useEffect } from 'react'
import {
  Play,
  Pause,
  Square,
  Mic,
  Upload,
  Download,
  Copy,
  Check,
  Loader2,
  AudioLines,
  FileAudio,
  SlidersHorizontal,
  Info,
  ChevronDown,
  Languages,
  Plus,
  Tag,
  History,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  VOICE_LANGUAGES,
  VOICE_CLONING_SCRIPT,
  type VoicePersona,
  type FishTtsModel,
  type FishAudioFormat,
  insertEmotionTag,
  formatDuration,
} from '@/lib/fish-audio'
import {
  EXPRESSIVE_TAG_PRESETS,
  autoEnhanceScript,
  parseExpressiveTokens,
  formatShortTimestamp,
  type StudioGenerationItem,
} from '@/lib/voice-studio-utils'
import { VoiceSignal } from './voice-studio-primitives'
import { DottedWaveform } from './voice-waveform-svg'

export type VoiceWorkbenchTab = 'tts' | 'clone' | 'stt'

export type GeneratedAudioItem = StudioGenerationItem

export interface TranscriptSegment {
  text: string
  start?: number
  end?: number
}

interface VoiceWorkbenchProps {
  voices: VoicePersona[]
  selectedVoiceId: string
  secondaryVoiceId?: string | null
  onSelectVoice: (voiceId: string) => void
  onVoiceCloned: (newVoice: VoicePersona) => void
  onAudioGenerated?: (item: StudioGenerationItem) => void
  activeTab?: VoiceWorkbenchTab
  onTabChange?: (tab: VoiceWorkbenchTab) => void
  fishConfigured?: boolean | null
  initialText?: string
  model?: FishTtsModel
  format?: FishAudioFormat
  speed?: number
  volume?: number
  onOpenSettings?: (tab?: 'settings' | 'history') => void
  onOpenVoicePicker?: () => void
  onOpenExpressionGuide?: () => void
  recreateSignal?: { id: string; text: string; voiceId?: string } | null
  isAuthenticated?: boolean
  onRequireAuth?: () => void
}

export function VoiceWorkbench({
  voices,
  selectedVoiceId,
  secondaryVoiceId = null,
  onSelectVoice,
  onVoiceCloned,
  onAudioGenerated,
  activeTab: controlledTab,
  onTabChange,
  initialText,
  model = 's3-pro',
  format = 'mp3',
  speed = 1.0,
  volume = 0,
  onOpenSettings,
  onOpenVoicePicker,
  onOpenExpressionGuide,
  recreateSignal = null,
  isAuthenticated = false,
  onRequireAuth,
}: VoiceWorkbenchProps) {
  const [internalTab, setInternalTab] = useState<VoiceWorkbenchTab>('tts')
  const tab = controlledTab ?? internalTab
  const setTab = (next: VoiceWorkbenchTab) => {
    setInternalTab(next)
    onTabChange?.(next)
  }

  const selectedVoice = voices.find((v) => v.id === selectedVoiceId) || voices[0]
  const secondaryVoice = secondaryVoiceId ? voices.find((v) => v.id === secondaryVoiceId) || null : null

  // TTS state — expressive script matching reference card
  const [language, setLanguage] = useState<string>('en')
  const [text, setText] = useState<string>(
    "[soft] [breathy] I knew you'd come back. [pause] [whisper] I always know. [long pause] [sad] You think you left quietly— [emphasis] you didn't."
  )
  const [showTagBar, setShowTagBar] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioDuration, setAudioDuration] = useState(0)
  const [audioTime, setAudioTime] = useState(0)
  const [ttsError, setTtsError] = useState<string | null>(null)

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Voice cloning state
  const [cloneTitle, setCloneTitle] = useState('')
  const [cloneDescription, setCloneDescription] = useState('')
  const [cloneFile, setCloneFile] = useState<File | null>(null)
  const [isRecordingClone, setIsRecordingClone] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const [cloning, setCloning] = useState(false)
  const [cloneNotice, setCloneNotice] = useState<string | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordedChunksRef = useRef<Blob[]>([])
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // STT state
  const [sttFile, setSttFile] = useState<File | null>(null)
  const [sttLanguage, setSttLanguage] = useState<string>('auto')
  const [transcribing, setTranscribing] = useState(false)
  const [transcript, setTranscript] = useState<string>('')
  const [segments, setSegments] = useState<TranscriptSegment[]>([])
  const [sttNotice, setSttNotice] = useState<string | null>(null)
  const [copiedTranscript, setCopiedTranscript] = useState(false)
  const [isRecordingStt, setIsRecordingStt] = useState(false)

  useEffect(() => {
    if (initialText && initialText.trim()) {
      setText(initialText)
    }
  }, [initialText])

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current)
    }
  }, [])

  const getSessionHeaders = (): Record<string, string> => {
    if (typeof window === 'undefined') return {}
    const token = localStorage.getItem('pictura_session')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  const runSpeechGeneration = async (overrideText?: string, overrideVoice?: VoicePersona) => {
    const scriptText = (overrideText ?? text).trim()
    const targetVoice = overrideVoice || selectedVoice
    if (!scriptText) {
      toast.error('Please enter some text first.')
      return
    }

    if (!isAuthenticated) {
      onRequireAuth?.()
      return
    }

    setGenerating(true)
    setTtsError(null)

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...getSessionHeaders(),
        },
        body: JSON.stringify({
          text: scriptText,
          referenceId: targetVoice?.referenceId,
          model,
          format,
          speed,
          volume,
        }),
      })

      if (res.status === 401) {
        onRequireAuth?.()
        return
      }

      if (res.ok) {
        const blob = await res.blob()
        const nextUrl = URL.createObjectURL(blob)
        if (audioUrl) URL.revokeObjectURL(audioUrl)
        setAudioUrl(nextUrl)

        const usedModel = res.headers.get('X-Voice-Model') || model
        const now = Date.now()

        onAudioGenerated?.({
          id: `clip-${now}`,
          type: 'tts',
          source: 'studio',
          text: scriptText,
          voiceId: targetVoice?.id,
          voiceName: targetVoice?.name || 'Pictura Voice',
          voiceAvatar: targetVoice?.avatar || '',
          model: usedModel,
          format,
          audioUrl: nextUrl,
          provider: 'pictura-voice',
          createdAt: formatShortTimestamp(now),
          timestamp: now,
        })

        toast.success(`Studio audio ready (${targetVoice?.name || 'Pictura Voice'})`)
        setTimeout(() => {
          audioRef.current?.play().catch(() => {})
        }, 60)
        return
      }

      const errData = await res.json().catch(() => ({}))
      const message =
        errData?.error ||
        'Could not synthesize studio audio right now. Verify your voice API key and try again.'
      setTtsError(message)
      toast.error(message)
    } catch {
      setTtsError('Network error while calling voice synthesis.')
      toast.error('Network error while calling voice synthesis.')
    } finally {
      setGenerating(false)
    }
  }

  // Trigger recreation when user selects Recreate from More Actions
  useEffect(() => {
    if (!recreateSignal) return
    setText(recreateSignal.text)
    const v = recreateSignal.voiceId
      ? voices.find((x) => x.id === recreateSignal.voiceId)
      : undefined
    void runSpeechGeneration(recreateSignal.text, v)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recreateSignal?.id])

  const handleLanguageChange = (nextCode: string) => {
    setLanguage(nextCode)
    const found = VOICE_LANGUAGES.find((l) => l.code === nextCode)
    if (found) setText(found.sampleText)
  }

  const handleInsertTag = (token: string) => {
    const el = textareaRef.current
    const cursorPos = el ? el.selectionStart : undefined
    const next = insertEmotionTag(text, token, cursorPos)
    setText(next)
    requestAnimationFrame(() => {
      if (el) {
        el.focus()
        const pos = typeof cursorPos === 'number' ? cursorPos + token.length + 2 : next.length
        el.setSelectionRange(pos, pos)
      }
    })
  }

  const handleAutoEnhance = () => {
    const enhanced = autoEnhanceScript(text)
    if (enhanced === text.trim()) {
      toast.info('Your script already includes performance tags')
      return
    }
    setText(enhanced)
    toast.success('Performance tags added to your script')
  }

  const toggleAudioPlayback = () => {
    if (audioUrl && audioRef.current) {
      if (isPlaying) audioRef.current.pause()
      else audioRef.current.play().catch(() => {})
    }
  }

  const startRecording = async (target: 'clone' | 'stt') => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      toast.error('Microphone recording is not supported in this browser. Upload an audio file instead.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      recordedChunksRef.current = []

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data)
      }

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop())
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        const file = new File([blob], `${target}-recording.webm`, {
          type: recorder.mimeType || 'audio/webm',
        })
        if (target === 'clone') {
          setCloneFile(file)
          setIsRecordingClone(false)
        } else {
          setSttFile(file)
          setIsRecordingStt(false)
        }
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current)
          recordingTimerRef.current = null
        }
        toast.success('Recording captured')
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setRecordingSeconds(0)
      if (target === 'clone') setIsRecordingClone(true)
      else setIsRecordingStt(true)

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1)
      }, 1000)
    } catch {
      toast.error('Microphone permission denied. Please allow access or upload an audio file.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
  }

  const handleCloneSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cloneTitle.trim()) {
      toast.error('Enter a voice name first.')
      return
    }
    if (!cloneFile) {
      toast.error('Record or upload a 10–30s voice sample first.')
      return
    }
    if (!isAuthenticated) {
      onRequireAuth?.()
      return
    }

    setCloning(true)
    setCloneNotice(null)

    try {
      const formData = new FormData()
      formData.append('title', cloneTitle.trim())
      formData.append('description', cloneDescription.trim())
      formData.append('voice', cloneFile)

      const res = await fetch('/api/voice/clone', {
        method: 'POST',
        credentials: 'include',
        headers: getSessionHeaders(),
        body: formData,
      })
      if (res.status === 401) {
        onRequireAuth?.()
        return
      }
      const data = await res.json().catch(() => ({}))

      if (res.ok && data.success) {
        const cloned: VoicePersona = {
          id: `cloned-${data.referenceId || Date.now()}`,
          referenceId: data.referenceId,
          name: data.title || cloneTitle.trim(),
          role: 'Custom Cloned Voice',
          traits: ['Cloned', 'Private', 'Instant'],
          language: 'en',
          accent: 'Custom Voice',
          avatar: voices[0]?.avatar || '/images/voice/voice_portrait_black_man_1796638252438.jpg',
          sampleScript: VOICE_CLONING_SCRIPT,
          pitch: 1.0,
          rate: 1.0,
          source: 'cloned',
        }
        onVoiceCloned(cloned)
        onSelectVoice(cloned.id)
        setCloneTitle('')
        setCloneDescription('')
        setCloneFile(null)
        setTab('tts')
        toast.success(`Voice "${cloned.name}" created and selected for Text to Speech`)
        return
      }

      if (data?.code === 'VOICE_ENGINE_NOT_CONFIGURED' || data?.code === 'FISH_AUDIO_NOT_CONFIGURED') {
        setCloneNotice('Connect your server voice API key to create persistent private voice clones.')
        toast.info('Server voice API key required for instant cloning')
        return
      }

      setCloneNotice(data?.error || 'Could not clone voice.')
      toast.error(data?.error || 'Could not clone voice.')
    } catch {
      setCloneNotice('Network error while creating voice clone.')
      toast.error('Network error while creating voice clone.')
    } finally {
      setCloning(false)
    }
  }

  const handleTranscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sttFile) {
      toast.error('Upload or record an audio file to transcribe.')
      return
    }
    if (!isAuthenticated) {
      onRequireAuth?.()
      return
    }

    setTranscribing(true)
    setSttNotice(null)
    setTranscript('')
    setSegments([])

    try {
      const formData = new FormData()
      formData.append('audio', sttFile)
      formData.append('language', sttLanguage)

      const res = await fetch('/api/voice/stt', {
        method: 'POST',
        credentials: 'include',
        headers: getSessionHeaders(),
        body: formData,
      })
      if (res.status === 401) {
        onRequireAuth?.()
        return
      }
      const data = await res.json().catch(() => ({}))

      if (res.ok) {
        setTranscript(data.text || '')
        setSegments(Array.isArray(data.segments) ? data.segments : [])
        toast.success('Transcription complete')
        return
      }

      if (data?.code === 'VOICE_ENGINE_NOT_CONFIGURED' || data?.code === 'FISH_AUDIO_NOT_CONFIGURED') {
        setSttNotice('Connect your server voice API key to run Pictura Transcribe 2 Pro speech-to-text.')
        toast.info('Server voice API key required for transcription')
        return
      }

      setSttNotice(data?.error || 'Could not transcribe audio.')
      toast.error(data?.error || 'Could not transcribe audio.')
    } catch {
      setSttNotice('Network error while transcribing audio.')
      toast.error('Network error while transcribing audio.')
    } finally {
      setTranscribing(false)
    }
  }

  const copyTranscript = () => {
    if (!transcript) return
    navigator.clipboard.writeText(transcript)
    setCopiedTranscript(true)
    toast.success('Transcript copied')
    setTimeout(() => setCopiedTranscript(false), 1800)
  }

  const tokenizedPreview = parseExpressiveTokens(text)

  return (
    <div className="space-y-4">
      {/* TEXT TO SPEECH STUDIO — Matches Reference Screenshot 7 cleanly in Pictura palette */}
      {tab === 'tts' && (
        <div className="voice-tts voice-surface rounded-[28px] overflow-hidden flex flex-col">
          {/* Card Header Bar: Grip + Avatar Ring + Voice Picker + Sliders Settings */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-5 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <AudioLines className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={() => (onOpenVoicePicker ? onOpenVoicePicker() : onOpenSettings?.('settings'))}
                className="flex items-center gap-2.5 min-w-0 rounded-full pr-2 py-1 hover:bg-secondary/60 transition-colors"
              >
                {selectedVoice?.avatar && (
                  <img
                    src={selectedVoice.avatar}
                    alt={selectedVoice.name}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full object-cover object-top ring-2 ring-primary ring-offset-2 ring-offset-card shrink-0"
                  />
                )}
                <span className="text-sm font-semibold text-foreground truncate">
                  {selectedVoice?.name}
                </span>
                <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
              </button>

              {secondaryVoice && (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  + {secondaryVoice.name}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:block relative">
                <select
                  aria-label="Language"
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="h-9 appearance-none rounded-full border border-border bg-background pl-3.5 pr-8 text-xs font-medium text-foreground cursor-pointer focus:outline-none focus:border-primary"
                >
                  {VOICE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              </div>

              <button
                type="button"
                onClick={() => onOpenSettings?.('settings')}
                aria-label="Open TTS settings and audio controls"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-secondary transition-colors"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Script Input Area */}
          <div className="voice-script px-5 sm:px-7 pb-4 space-y-3">
            <div className="voice-editor-meta">
              <span>Your script</span>
              <span className="font-mono tabular-nums">{text.length} / 4000</span>
            </div>
            <label htmlFor="tts-script-textarea" className="sr-only">
              Speech script
            </label>
            <textarea
              ref={textareaRef}
              id="tts-script-textarea"
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={4000}
              placeholder="Write anything to speak... Insert emotion tags like [soft], [whisper], or [long pause]."
              className="w-full min-h-[190px] sm:min-h-[240px] bg-transparent text-base sm:text-lg leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none resize-y"
            />

            {/* Inline Live Token Preview Strip when tags exist */}
            {showPreview && tokenizedPreview.some((s) => s.kind === 'tag') && (
              <div className="voice-script-preview rounded-2xl bg-secondary/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                {tokenizedPreview.map((seg, idx) =>
                  seg.kind === 'tag' ? (
                    <span
                      key={idx}
                      className="inline-block font-mono text-[11px] bg-secondary text-primary px-1.5 py-0.5 rounded mx-0.5 border border-border/60"
                    >
                      {seg.value}
                    </span>
                  ) : (
                    <span key={idx} className="text-foreground/85">
                      {seg.value}
                    </span>
                  )
                )}
              </div>
            )}

            <div className="voice-editor-meta">
              <button type="button" aria-expanded={showTagBar} onClick={() => setShowTagBar((value) => !value)}
                className="inline-flex min-h-11 items-center gap-2 text-primary font-medium">
                <Tag className="h-4 w-4" /> Performance tags <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-pressed={showPreview} onClick={() => setShowPreview((value) => !value)}
                className="min-h-11 font-medium hover:text-primary">
                {showPreview ? 'Hide preview' : 'Preview tags'}
              </button>
            </div>
            {/* Quick Tag Insert Strip */}
            {showTagBar && (
              <div className="voice-tag-tray">
                {EXPRESSIVE_TAG_PRESETS.slice(0, 8).map((tag) => (
                  <button
                    key={tag.token}
                    type="button"
                    onClick={() => handleInsertTag(tag.token)}
                    className="rounded-lg border border-border bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-foreground hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
                  >
                    {tag.token}
                  </button>
                ))}
              </div>
            )}

            {ttsError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{ttsError}</span>
              </div>
            )}

            {audioUrl && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/40 px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={toggleAudioPlayback}
                    aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                  </button>
                  <DottedWaveform active={isPlaying} bars={16} className="hidden xs:flex" />
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {formatDuration(audioTime)} / {formatDuration(audioDuration)}
                  </span>
                </div>
                <a
                  href={audioUrl}
                  download={`pictura-voice-${selectedVoice?.id || 'clip'}.${format}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-secondary whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </a>
              </div>
            )}
          </div>

          {/* Bottom Floating Action Bar (Matching Reference Screenshot 7: [+] [Auto Tag]   0/4000   [Generate]) */}
          <div className="voice-tts-toolbar flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 sm:px-6 py-3.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (onOpenExpressionGuide ? onOpenExpressionGuide() : setShowTagBar((p) => !p))}
                aria-label="Open expression tag guide"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground hover:border-primary transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleAutoEnhance}
                aria-label="Auto tag script with expressions"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:border-primary transition-colors whitespace-nowrap"
              >
                <Tag className="h-3.5 w-3.5 text-primary" />
                <span>Auto Tag</span>
              </button>

              <button type="button" onClick={() => onOpenSettings?.('history')}
                aria-label="Open generation history" className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-muted-foreground hover:text-primary">
                <History className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => runSpeechGeneration()}
              disabled={generating || !text.trim()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating audio…</span>
                </>
              ) : (
                <span>Generate</span>
              )}
            </button>
          </div>

          {generating && <div className="py-5"><VoiceSignal label="Giving your script a voice…" /></div>}
          {audioUrl && (
            <audio
              ref={audioRef}
              src={audioUrl}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration)}
              onTimeUpdate={(e) => setAudioTime(e.currentTarget.currentTime)}
              className="hidden"
            />
          )}
        </div>
      )}

      {/* VOICE CLONING WORKBENCH */}
      {tab === 'clone' && (
        <form onSubmit={handleCloneSubmit} className="voice-clone rounded-[26px] border border-border bg-card p-5 sm:p-7 space-y-5">
          <div className="rounded-2xl border border-border bg-secondary/35 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Original reading script</span>
              <span>15–30 seconds recommended</span>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-foreground">
              &ldquo;{VOICE_CLONING_SCRIPT}&rdquo;
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="clone-voice-name" className="block text-xs font-medium text-foreground mb-1.5">
                Voice name
              </label>
              <input
                id="clone-voice-name"
                type="text"
                value={cloneTitle}
                onChange={(e) => setCloneTitle(e.target.value)}
                placeholder="e.g. Studio Narrator"
                className="w-full h-11 rounded-full border border-border bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="clone-voice-desc" className="block text-xs font-medium text-foreground mb-1.5">
                Voice description (optional)
              </label>
              <input
                id="clone-voice-desc"
                type="text"
                value={cloneDescription}
                onChange={(e) => setCloneDescription(e.target.value)}
                placeholder="Warm conversational tone"
                className="w-full h-11 rounded-full border border-border bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
            {!isRecordingClone ? (
              <button
                type="button"
                onClick={() => startRecording('clone')}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-5 h-11 text-sm font-medium text-background hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <Mic className="h-4 w-4" />
                Start Recording
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-destructive px-5 h-11 text-sm font-medium text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Recording ({formatDuration(recordingSeconds)})
              </button>
            )}

            <label className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-background px-5 h-11 text-sm font-medium text-foreground hover:bg-secondary/60 cursor-pointer transition-colors whitespace-nowrap shrink-0">
              <Upload className="h-4 w-4 text-muted-foreground" />
              <span>Upload Audio Sample</span>
              <input
                type="file"
                accept="audio/*"
                className="sr-only"
                onChange={(e) => setCloneFile(e.target.files?.[0] || null)}
              />
            </label>

            {cloneFile && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground min-w-0">
                <FileAudio className="h-4 w-4 text-primary shrink-0" />
                <span className="min-w-0 flex-1 break-words text-foreground font-medium">{cloneFile.name}</span>
                <span className="basis-full pl-6 whitespace-nowrap">({Math.max(1, Math.round(cloneFile.size / 1024))} KB)</span>
              </div>
            )}
          </div>

          {cloneNotice && (
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/50 px-4 py-3 text-xs text-muted-foreground">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
              <span>{cloneNotice}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border pt-4">
            <span className="text-xs text-muted-foreground">
              Cloned voices are stored privately under your Pictura Voice workspace.
            </span>
            <button
              type="submit"
              disabled={cloning || !cloneTitle.trim() || !cloneFile}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 h-11 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {cloning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating Voice...
                </>
              ) : (
                'Create Cloned Voice'
              )}
            </button>
          </div>
        </form>
      )}

      {/* SPEECH TO TEXT WORKBENCH */}
      {tab === 'stt' && (
        <form onSubmit={handleTranscribe} className="voice-transcribe rounded-[26px] border border-border bg-card p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-background px-5 h-11 text-sm font-medium text-foreground hover:bg-secondary/60 cursor-pointer transition-colors whitespace-nowrap shrink-0">
                <Upload className="h-4 w-4 text-muted-foreground" />
                <span>Choose Audio File</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="sr-only"
                  onChange={(e) => setSttFile(e.target.files?.[0] || null)}
                />
              </label>

              {!isRecordingStt ? (
                <button
                  type="button"
                  onClick={() => startRecording('stt')}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-background px-5 h-11 text-sm font-medium text-foreground hover:bg-secondary/60 transition-colors whitespace-nowrap shrink-0"
                >
                  <Mic className="h-4 w-4 text-primary" />
                  Record Mic
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-destructive px-5 h-11 text-sm font-medium text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Stop ({formatDuration(recordingSeconds)})
                </button>
              )}
            </div>

            <div className="relative flex items-center w-full sm:w-auto">
              <Languages className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground shrink-0" />
              <label htmlFor="stt-language-select" className="sr-only">
                Transcription language
              </label>
              <select
                id="stt-language-select"
                value={sttLanguage}
                onChange={(e) => setSttLanguage(e.target.value)}
                className="w-full sm:w-auto h-11 appearance-none rounded-full border border-border bg-background pl-10 pr-9 text-sm font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="auto">Auto-detect language</option>
                {VOICE_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.nativeName})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            </div>
          </div>

          {sttFile ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-secondary/35 px-4 py-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <FileAudio className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm font-medium text-foreground truncate">{sttFile.name}</span>
                <span className="text-xs text-muted-foreground shrink-0">
                  {Math.max(1, Math.round(sttFile.size / 1024))} KB
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSttFile(null)}
                className="self-end sm:self-auto shrink-0 whitespace-nowrap text-xs text-muted-foreground hover:text-foreground"
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-background px-6 py-8 text-center">
              <p className="text-sm font-medium text-foreground">
                Upload MP3, WAV, WebM, OGG, M4A, or FLAC up to 15 MB
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Transcribed by Pictura Transcribe 2 Pro with accurate timestamps and punctuation.
              </p>
            </div>
          )}

          {sttNotice && (
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/50 px-4 py-3 text-xs text-muted-foreground">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
              <span>{sttNotice}</span>
            </div>
          )}

          {transcript && (
            <div className="rounded-xl border border-border bg-background p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Transcript</span>
                <button
                  type="button"
                  onClick={copyTranscript}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                >
                  {copiedTranscript ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedTranscript ? 'Copied' : 'Copy text'}
                </button>
              </div>
              <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">{transcript}</p>
              {segments.length > 0 && (
                <div className="border-t border-border pt-3 space-y-1.5">
                  {segments.slice(0, 8).map((seg, idx) => (
                    <div key={idx} className="flex items-baseline gap-3 text-xs">
                      <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                        {formatDuration(seg.start ?? 0)}
                      </span>
                      <span className="text-foreground">{seg.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border pt-4">
            <span className="text-xs text-muted-foreground">Model: Pictura Transcribe 2 Pro</span>
            <button
              type="submit"
              disabled={transcribing || !sttFile}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 h-11 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {transcribing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Transcribing...
                </>
              ) : (
                'Transcribe Audio'
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
