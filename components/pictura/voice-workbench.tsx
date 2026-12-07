'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Play,
  Pause,
  Square,
  Mic,
  Upload,
  Download,
  Copy,
  Check,
  Volume2,
  Loader2,
  AudioLines,
  FileAudio,
  SlidersHorizontal,
  Info,
  ChevronDown,
  Languages,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  VOICE_LANGUAGES,
  EMOTION_TAGS,
  VOICE_CLONING_SCRIPT,
  type VoicePersona,
  type FishTtsModel,
  type FishAudioFormat,
  insertEmotionTag,
  formatDuration,
  stripEmotionTagsForBrowserSpeech,
} from '@/lib/fish-audio'
import { DottedWaveform } from './voice-waveform-svg'

export type VoiceWorkbenchTab = 'tts' | 'clone' | 'stt'

export interface GeneratedAudioItem {
  id: string
  text: string
  voiceName: string
  voiceAvatar: string
  model: string
  format: FishAudioFormat
  audioUrl?: string
  provider: 'fish-audio' | 'browser-preview'
  createdAt: string
}

export interface TranscriptSegment {
  text: string
  start?: number
  end?: number
}

interface VoiceWorkbenchProps {
  voices: VoicePersona[]
  selectedVoiceId: string
  onSelectVoice: (voiceId: string) => void
  onVoiceCloned: (newVoice: VoicePersona) => void
  onAudioGenerated?: (item: GeneratedAudioItem) => void
  activeTab?: VoiceWorkbenchTab
  onTabChange?: (tab: VoiceWorkbenchTab) => void
  fishConfigured?: boolean | null
  initialText?: string
}

export function VoiceWorkbench({
  voices,
  selectedVoiceId,
  onSelectVoice,
  onVoiceCloned,
  onAudioGenerated,
  activeTab: controlledTab,
  onTabChange,
  fishConfigured = null,
  initialText,
}: VoiceWorkbenchProps) {
  const [internalTab, setInternalTab] = useState<VoiceWorkbenchTab>('tts')
  const tab = controlledTab ?? internalTab
  const setTab = (next: VoiceWorkbenchTab) => {
    setInternalTab(next)
    onTabChange?.(next)
  }

  const selectedVoice = voices.find((v) => v.id === selectedVoiceId) || voices[0]

  // TTS state
  const [language, setLanguage] = useState<string>('en')
  const [text, setText] = useState<string>(VOICE_LANGUAGES[0].sampleText)
  const [model, setModel] = useState<FishTtsModel>('s3-pro')
  const [format, setFormat] = useState<FishAudioFormat>('mp3')
  const [speed, setSpeed] = useState<number>(1.0)
  const [showControls, setShowControls] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioDuration, setAudioDuration] = useState(0)
  const [audioTime, setAudioTime] = useState(0)
  const [usingFallbackNotice, setUsingFallbackNotice] = useState(false)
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

  // Sync prefilled text from workspace quick prompt
  useEffect(() => {
    if (initialText && initialText.trim()) {
      setText(initialText)
    }
  }, [initialText])

  // Cleanup object URLs & timers
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current)
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [audioUrl])

  const handleLanguageChange = (nextCode: string) => {
    setLanguage(nextCode)
    const found = VOICE_LANGUAGES.find((l) => l.code === nextCode)
    if (found) {
      setText(found.sampleText)
    }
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

  const playBrowserSpeechPreview = useCallback(
    (scriptText: string, voice: VoicePersona) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setTtsError('Browser speech preview is unavailable right now. Configure the server voice API key for S3 Pro synthesis.')
        return
      }
      window.speechSynthesis.cancel()
      const clean = stripEmotionTagsForBrowserSpeech(scriptText)
      const utterance = new SpeechSynthesisUtterance(clean)
      utterance.rate = Math.min(2, Math.max(0.6, speed * voice.rate))
      utterance.pitch = voice.pitch
      utterance.lang = language === 'en' ? 'en-US' : language
      utterance.onstart = () => setIsPlaying(true)
      utterance.onend = () => setIsPlaying(false)
      utterance.onerror = () => setIsPlaying(false)
      window.speechSynthesis.speak(utterance)
    },
    [language, speed]
  )

  const handleGenerateSpeech = async () => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Please enter some text first.')
      return
    }

    setGenerating(true)
    setTtsError(null)
    setUsingFallbackNotice(false)

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          referenceId: selectedVoice?.referenceId,
          model,
          format,
          speed,
        }),
      })

      if (res.ok) {
        const blob = await res.blob()
        const nextUrl = URL.createObjectURL(blob)
        if (audioUrl) URL.revokeObjectURL(audioUrl)
        setAudioUrl(nextUrl)

        onAudioGenerated?.({
          id: `clip-${Date.now()}`,
          text: trimmed,
          voiceName: selectedVoice?.name || 'Pictura Voice',
          voiceAvatar: selectedVoice?.avatar || '',
          model,
          format,
          audioUrl: nextUrl,
          provider: 'fish-audio',
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        })

        toast.success('Audio generated with Pictura Voice S3 Pro')
        setTimeout(() => {
          audioRef.current?.play().catch(() => {})
        }, 60)
        return
      }

      const errData = await res.json().catch(() => ({}))
      if (errData?.code === 'VOICE_ENGINE_NOT_CONFIGURED' || errData?.code === 'FISH_AUDIO_NOT_CONFIGURED') {
        setUsingFallbackNotice(true)
        playBrowserSpeechPreview(trimmed, selectedVoice)
        onAudioGenerated?.({
          id: `preview-${Date.now()}`,
          text: trimmed,
          voiceName: selectedVoice?.name || 'Pictura Voice',
          voiceAvatar: selectedVoice?.avatar || '',
          model: `${model} (preview)`,
          format,
          provider: 'browser-preview',
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        })
        toast.info('Playing instant local voice preview')
        return
      }

      setTtsError(errData?.error || 'Could not synthesize audio.')
      toast.error(errData?.error || 'Could not synthesize audio.')
    } catch {
      setTtsError('Network error while calling voice synthesis.')
      toast.error('Network error while calling voice synthesis.')
    } finally {
      setGenerating(false)
    }
  }

  const toggleAudioPlayback = () => {
    if (audioUrl && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause()
      } else {
        audioRef.current.play().catch(() => {})
      }
      return
    }
    if (isPlaying && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setIsPlaying(false)
    } else if (usingFallbackNotice) {
      playBrowserSpeechPreview(text, selectedVoice)
    }
  }

  // Microphone recording helper for Cloning & STT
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

    setCloning(true)
    setCloneNotice(null)

    try {
      const formData = new FormData()
      formData.append('title', cloneTitle.trim())
      formData.append('description', cloneDescription.trim())
      formData.append('voice', cloneFile)

      const res = await fetch('/api/voice/clone', {
        method: 'POST',
        body: formData,
      })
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
        setCloneNotice(
          'Connect your server voice API key to create persistent private voice clones.'
        )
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
        body: formData,
      })
      const data = await res.json().catch(() => ({}))

      if (res.ok) {
        setTranscript(data.text || '')
        setSegments(Array.isArray(data.segments) ? data.segments : [])
        toast.success('Transcription complete')
        return
      }

      if (data?.code === 'VOICE_ENGINE_NOT_CONFIGURED' || data?.code === 'FISH_AUDIO_NOT_CONFIGURED') {
        setSttNotice(
          'Connect your server voice API key to run Pictura Transcribe 2 Pro speech-to-text.'
        )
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

  return (
    <div className="w-full rounded-2xl border border-border bg-card overflow-hidden">
      {/* Top Tab Bar — Clean Segmented Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/40 px-4 py-3 sm:px-6">
        <div
          role="tablist"
          aria-label="Voice tools"
          className="inline-flex items-center gap-1 rounded-full border border-border bg-background p-1"
        >
          {(
            [
              { id: 'tts', label: 'Text to Speech' },
              { id: 'clone', label: 'Voice Cloning' },
              { id: 'stt', label: 'Speech to Text' },
            ] as const
          ).map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                  active
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>Pictura Voice S3 Pro</span>
          {fishConfigured === false && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-primary font-medium">Preview mode</span>
            </>
          )}
        </div>
      </div>

      {/* TAB 1: TEXT TO SPEECH */}
      {tab === 'tts' && (
        <div className="p-5 sm:p-6 space-y-5">
          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Language Selector */}
              <div className="relative flex items-center">
                <Languages className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
                <label className="sr-only" htmlFor="tts-language-select">
                  Language
                </label>
                <select
                  id="tts-language-select"
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="h-10 appearance-none rounded-full border border-border bg-background pl-10 pr-9 text-sm font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
                >
                  {VOICE_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label === lang.nativeName
                        ? lang.label
                        : `${lang.label} (${lang.nativeName})`}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              </div>

              {/* Voice Selector */}
              <div className="relative flex items-center gap-2 rounded-full border border-border bg-background pl-1.5 pr-8 h-10">
                {selectedVoice?.avatar && (
                  <img
                    src={selectedVoice.avatar}
                    alt={selectedVoice.name}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full object-cover object-top shrink-0"
                  />
                )}
                <label className="sr-only" htmlFor="tts-voice-select">
                  Voice persona
                </label>
                <select
                  id="tts-voice-select"
                  value={selectedVoice?.id || ''}
                  onChange={(e) => onSelectVoice(e.target.value)}
                  className="appearance-none bg-transparent text-sm font-medium text-foreground focus:outline-none pr-1 cursor-pointer"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {v.role}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowControls((prev) => !prev)}
              aria-expanded={showControls}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3.5 h-10 text-xs font-medium text-foreground hover:bg-secondary/60 transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
              Model &amp; Speed
            </button>
          </div>

          {/* Expandable Model / Speed / Format Bar */}
          {showControls && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-border bg-secondary/30 p-4">
              <div>
                <label htmlFor="tts-model-select" className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Voice Model
                </label>
                <select
                  id="tts-model-select"
                  value={model}
                  onChange={(e) => setModel(e.target.value as FishTtsModel)}
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="s3-pro">S3 Pro (Flagship Expressive)</option>
                  <option value="s2.1-pro">S2.1 Pro (Balanced)</option>
                  <option value="s1">S1 (Classic)</option>
                </select>
              </div>

              <div>
                <label htmlFor="tts-format-select" className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Audio Format
                </label>
                <select
                  id="tts-format-select"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as FishAudioFormat)}
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="mp3">MP3 (Compressed)</option>
                  <option value="wav">WAV (Studio Lossless)</option>
                  <option value="opus">Opus (Streaming)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="tts-speed-range" className="text-xs font-medium text-muted-foreground">
                    Speaking Speed
                  </label>
                  <span className="font-mono text-xs tabular-nums text-foreground">{speed.toFixed(2)}x</span>
                </div>
                <input
                  id="tts-speed-range"
                  type="range"
                  min={0.65}
                  max={1.5}
                  step={0.05}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
            </div>
          )}

          {/* Script Textarea */}
          <div>
            <label htmlFor="tts-script-textarea" className="sr-only">
              Speech script
            </label>
            <textarea
              ref={textareaRef}
              id="tts-script-textarea"
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={4000}
              placeholder="Write anything to speak... Insert emotion tags like (happy), (calm), or (whisper)."
              className="w-full rounded-xl border border-border bg-background p-4 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-y"
            />
          </div>

          {/* Emotion & Delivery Tags Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground mr-1">Insert expression:</span>
              {EMOTION_TAGS.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => handleInsertTag(tag.token)}
                  className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary transition-colors whitespace-nowrap shrink-0"
                >
                  {tag.token}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {text.length} / 4000
            </span>
          </div>

          {/* Error or Fallback Notice */}
          {ttsError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{ttsError}</span>
            </div>
          )}

          {usingFallbackNotice && (
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/50 px-4 py-3 text-xs text-muted-foreground">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
              <span>
                Playing local browser speech preview. Studio-grade S3 Pro MP3/WAV streams automatically when your server voice API key is active.
              </span>
            </div>
          )}

          {/* Action Footer + Audio Player */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border pt-4">
            <div className="flex items-center gap-3 min-w-0">
              {(audioUrl || usingFallbackNotice) && (
                <>
                  <button
                    type="button"
                    onClick={toggleAudioPlayback}
                    aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-foreground text-background hover:opacity-90 transition-opacity"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                  </button>
                  <DottedWaveform active={isPlaying} bars={18} className="hidden xs:flex" />
                  {audioUrl && (
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {formatDuration(audioTime)} / {formatDuration(audioDuration)}
                    </span>
                  )}
                  {audioUrl && (
                    <a
                      href={audioUrl}
                      download={`pictura-voice-${selectedVoice?.id || 'clip'}.${format}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  )}
                </>
              )}
              {!audioUrl && !usingFallbackNotice && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Volume2 className="h-4 w-4 text-primary shrink-0" />
                  <span>
                    {selectedVoice?.name} · {selectedVoice?.traits.join(' · ')}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleGenerateSpeech}
              disabled={generating || !text.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 h-11 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Synthesizing...
                </>
              ) : (
                <>
                  <AudioLines className="h-4 w-4" />
                  Generate Speech
                </>
              )}
            </button>
          </div>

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

      {/* TAB 2: VOICE CLONING */}
      {tab === 'clone' && (
        <form onSubmit={handleCloneSubmit} className="p-5 sm:p-6 space-y-5">
          <div className="rounded-xl border border-border bg-secondary/35 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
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

          {/* Record or Upload Sample */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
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
                onChange={(e) => {
                  const file = e.target.files?.[0] || null
                  setCloneFile(file)
                }}
              />
            </label>

            {cloneFile && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground truncate">
                <FileAudio className="h-4 w-4 text-primary shrink-0" />
                <span className="truncate text-foreground font-medium">{cloneFile.name}</span>
                <span>({Math.max(1, Math.round(cloneFile.size / 1024))} KB)</span>
              </div>
            )}
          </div>

          {cloneNotice && (
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/50 px-4 py-3 text-xs text-muted-foreground">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
              <span>{cloneNotice}</span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="text-xs text-muted-foreground">
              Cloned voices are stored privately under your Pictura Voice workspace.
            </span>
            <button
              type="submit"
              disabled={cloning || !cloneTitle.trim() || !cloneFile}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 h-11 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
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

      {/* TAB 3: SPEECH TO TEXT */}
      {tab === 'stt' && (
        <form onSubmit={handleTranscribe} className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

            <div className="relative flex items-center">
              <Languages className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
              <label htmlFor="stt-language-select" className="sr-only">
                Transcription language
              </label>
              <select
                id="stt-language-select"
                value={sttLanguage}
                onChange={(e) => setSttLanguage(e.target.value)}
                className="h-11 appearance-none rounded-full border border-border bg-background pl-10 pr-9 text-sm font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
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
            <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/35 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileAudio className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm font-medium text-foreground truncate">{sttFile.name}</span>
                <span className="text-xs text-muted-foreground shrink-0">
                  {Math.max(1, Math.round(sttFile.size / 1024))} KB
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSttFile(null)}
                className="text-xs text-muted-foreground hover:text-foreground"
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

          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="text-xs text-muted-foreground">
              Model: Pictura Transcribe 2 Pro
            </span>
            <button
              type="submit"
              disabled={transcribing || !sttFile}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 h-11 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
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
