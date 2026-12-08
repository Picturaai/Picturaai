'use client'

import React, { useState, useRef, useEffect } from 'react'
import {
  Search,
  ChevronDown,
  Play,
  Pause,
  MoreHorizontal,
  Download,
  Upload,
  AudioLines,
  Plus,
  Trash2,
  BookOpen,
  Disc3,
  LayoutGrid,
  List,
  FolderCheck,
  Loader2,
  Volume2,
  ArrowRight,
  Mic,
} from 'lucide-react'
import { toast } from 'sonner'
import type { VoicePersona } from '@/lib/fish-audio'
import {
  type StudioGenerationItem,
  type StudioGenerationType,
  type AudiobookProject,
  type AudiobookBlock,
  parseExpressiveTokens,
  filterAndGroupGenerations,
  getGenerationTypeLabel,
  renderProceduralSoundEffect,
  encodeWavFromMonoSamples,
  splitAudioBufferIntoStems,
  formatShortTimestamp,
} from '@/lib/voice-studio-utils'

/* 1. CREATE VOICE — PICK A METHOD (Matches Screenshot 2 cleanly in Pictura palette) */
export function VoiceMethodPicker({
  onSelectInstantClone,
  onSelectVoiceLibrary,
}: {
  onSelectInstantClone: () => void
  onSelectVoiceLibrary: () => void
}) {
  return (
    <div className="w-full py-2 sm:py-4 space-y-6">
      <h2 className="text-center text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
        Make it your voice
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Option 1: Instant Voice Clone */}
        <button
          type="button"
          onClick={onSelectInstantClone}
          className="voice-method-card group w-full text-left rounded-[26px] bg-card p-6 sm:p-8 hover:border-primary transition-colors space-y-5"
        >
          <div className="space-y-2">
            <ArrowRight aria-hidden="true" className="voice-method-arrow h-5 w-5" /><h3 className="text-xl font-semibold text-foreground">Instant Voice Clone</h3>
            <p className="text-sm text-muted-foreground">
              Record or upload a clear sample of a voice you have permission to use.
            </p>
            <p className="text-xs text-muted-foreground pt-1">
              <span className="voice-method-chip">10–30s sample</span> <span className="voice-method-chip">Your recordings</span>
            </p>
          </div>

          {/* Custom Warm Terracotta Dual-Profile Acoustic Bridge SVG */}
          <div className="flex items-center justify-center py-3">
            <svg
              aria-hidden="true"
              viewBox="0 0 280 120"
              className="w-64 max-w-full h-28"
              fill="none"
            >
              <defs>
                <radialGradient id="picturaCloneGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#C87941" stopOpacity="0.95" />
                  <stop offset="65%" stopColor="#D8925C" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#C87941" stopOpacity="0.15" />
                </radialGradient>
                <linearGradient id="picturaGrayHead" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D7CEC4" />
                  <stop offset="100%" stopColor="#ECE6DE" />
                </linearGradient>
              </defs>

              {/* Left neutral silhouette */}
              <path
                d="M72 95 C72 80 80 74 86 70 C83 66 80 61 81 53 C82 43 89 37 97 38 C105 39 109 45 109 53 C109 59 107 64 104 68 C109 73 114 81 114 95 Z"
                fill="url(#picturaGrayHead)"
              />

              {/* Right warm terracotta silhouette */}
              <path
                d="M168 95 C168 80 174 72 179 68 C176 63 175 56 176 48 C178 37 187 30 198 31 C209 32 216 41 215 53 C214 60 211 65 207 69 C214 74 220 82 220 95 Z"
                fill="url(#picturaCloneGlow)"
              />

              {/* Acoustic orbital bridge + center arrow */}
              <ellipse
                cx="141"
                cy="60"
                rx="18"
                ry="46"
                stroke="#C87941"
                strokeOpacity="0.35"
                strokeWidth="1.2"
              />
              <path
                d="M108 60 H126 M156 60 H174"
                stroke="#8C7E71"
                strokeOpacity="0.55"
                strokeWidth="1.4"
                strokeDasharray="2 3"
              />
              <circle cx="141" cy="60" r="10" fill="#1B1613" />
              <path
                d="M137 60 H145 M142.5 57.5 L145.5 60 L142.5 62.5"
                stroke="#FAF6F0"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </button>

        {/* Option 2: Voice Design */}
        <button
          type="button"
          onClick={onSelectVoiceLibrary}
          className="voice-method-card group w-full text-left rounded-[26px] bg-card p-6 sm:p-8 hover:border-primary transition-colors space-y-5"
        >
          <div className="space-y-2">
            <ArrowRight aria-hidden="true" className="voice-method-arrow h-5 w-5" /><h3 className="text-xl font-semibold text-foreground">Find a voice</h3>
            <p className="text-sm text-muted-foreground">
              Find a narrator in your voice library, preview their delivery and start creating.
            </p>
            <p className="text-xs text-muted-foreground pt-1">
              <span className="voice-method-chip">Voice library</span> <span className="voice-method-chip">Preview & choose</span>
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 py-2">
            <div className="space-y-3 min-w-0">
              <div className="flex items-center gap-3 rounded-2xl border border-border bg-secondary/50 px-3.5 py-2.5 w-28 sm:w-36 max-w-full">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-card border border-border text-xs font-semibold text-foreground">
                  T
                </span>
                <div className="space-y-1.5 flex-1">
                  <div className="h-2 rounded-full bg-border w-full" />
                  <div className="h-2 rounded-full bg-border w-2/3" />
                </div>
              </div>
              <svg aria-hidden="true" viewBox="0 0 80 34" className="w-20 h-8 ml-8" fill="none">
                <path
                  d="M8 6 C14 22, 34 26, 66 20 M59 14 L67 20 L60 27"
                  stroke="#C87941"
                  strokeOpacity="0.45"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="relative h-24 w-24 rounded-full overflow-hidden border border-border bg-secondary shrink-0 flex items-center justify-center">
              <img
                src="/images/album-palm-wine.jpg"
                alt="Designed voice texture"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-foreground/20 flex items-center justify-center">
                <div className="flex items-center gap-[3px]">
                  {[10, 18, 26, 14, 22, 12].map((h, i) => (
                    <span
                      key={i}
                      className="w-[2.5px] rounded-full bg-[#FAF6F0]"
                      style={{ height: `${h}px` }}
                    />
                  ))}
                </div>
              </div>
              <span className="absolute bottom-1 right-1 flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-background">
                <Play className="h-3 w-3 fill-current ml-0.5" />
              </span>
            </div>
          </div>
        </button>
      </div>
    </div>
  )
}

/* 2. VOICE DESIGN STUDIO (Original character builder from text prompt) */
const VOICE_DESIGN_PRESETS = [
  'Warm, calm West African baritone narrator with steady documentary cadence',
  'Crisp, upbeat podcast host with expressive intonation and friendly pace',
  'Velvety late-night audiobook storyteller with soft pauses and rich depth',
]

export function VoiceDesignStudio({
  onVoiceDesigned,
  onBack,
}: {
  onVoiceDesigned: (voice: VoicePersona) => void
  onBack: () => void
}) {
  const [name, setName] = useState('')
  const [prompt, setPrompt] = useState(VOICE_DESIGN_PRESETS[0])
  const [sampleText, setSampleText] = useState(
    '[calm] Every story carries its own rhythm, shaped by breath and quiet detail.'
  )
  const [creating, setCreating] = useState(false)

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !prompt.trim()) {
      toast.error('Please enter a voice name and description.')
      return
    }
    setCreating(true)
    setTimeout(() => {
      const designed: VoicePersona = {
        id: `designed-${Date.now()}`,
        name: name.trim(),
        role: 'Designed Original Voice',
        traits: prompt
          .split(/[,\s]+/)
          .filter((w) => w.length > 3)
          .slice(0, 3),
        language: 'en',
        accent: 'Custom Voice Design',
        avatar: '/images/voice/voice_portrait_south_asian_man_1796638253888.jpg',
        sampleScript: sampleText.trim() || VOICE_DESIGN_PRESETS[0],
        pitch: 1.0,
        rate: 1.0,
        source: 'cloned',
      }
      onVoiceDesigned(designed)
      setCreating(false)
      toast.success(`"${designed.name}" created and selected for Text to Speech`)
    }, 350)
  }

  return (
    <form onSubmit={handleCreate} className="w-full rounded-[26px] border border-border bg-card p-6 sm:p-8 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Voice Design</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Describe an original persona in plain text and start speaking right away.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary"
        >
          Back
        </button>
      </div>

      <div>
        <label htmlFor="design-voice-name" className="block text-xs font-medium text-foreground mb-1.5">
          Character name
        </label>
        <input
          id="design-voice-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Tariq Narrator"
          className="w-full h-11 rounded-full border border-border bg-background px-4 text-sm text-foreground focus:outline-none focus:border-primary"
        />
      </div>

      <div>
        <label htmlFor="design-voice-prompt" className="block text-xs font-medium text-foreground mb-1.5">
          Voice description
        </label>
        <textarea
          id="design-voice-prompt"
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe tone, age, warmth, pace, and accent..."
          className="w-full rounded-2xl border border-border bg-background p-4 text-sm text-foreground focus:outline-none focus:border-primary"
        />
        <div className="flex flex-wrap gap-2 mt-2.5">
          {VOICE_DESIGN_PRESETS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPrompt(preset)}
              className="rounded-lg border border-border bg-secondary/40 px-2.5 py-1 text-xs text-foreground hover:border-primary transition-colors text-left"
            >
              Preset {idx + 1}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="design-sample-script" className="block text-xs font-medium text-foreground mb-1.5">
          Audition line
        </label>
        <input
          id="design-sample-script"
          type="text"
          value={sampleText}
          onChange={(e) => setSampleText(e.target.value)}
          className="w-full h-11 rounded-full border border-border bg-background px-4 text-sm text-foreground focus:outline-none focus:border-primary"
        />
      </div>

      <button
        type="submit"
        disabled={creating}
        className="w-full h-11 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
      >
        <AudioLines className="h-4 w-4" />
        <span>{creating ? 'Creating voice...' : 'Design & Use Voice'}</span>
      </button>
    </form>
  )
}

/* 3. SOUND EFFECTS STUDIO (Real procedural WAV audio synthesis + download + history) */
const SFX_PROMPTS = [
  'Gentle rain on studio glass with distant thunder',
  'Warm analog chord pad swell',
  'Crisp wooden stage footsteps',
  'Soft studio chime notification',
  'Cinematic transition sweep whoosh',
]

export function SoundEffectsStudio({
  onGenerated,
  onOpenPlayer,
}: {
  onGenerated: (item: StudioGenerationItem) => void
  onOpenPlayer: (item: StudioGenerationItem) => void
}) {
  const [prompt, setPrompt] = useState(SFX_PROMPTS[0])
  const [duration, setDuration] = useState(4)
  const [generating, setGenerating] = useState(false)
  const [latestItem, setLatestItem] = useState<StudioGenerationItem | null>(null)

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!prompt.trim()) {
      toast.error('Describe the sound effect you want to create.')
      return
    }
    setGenerating(true)
    setTimeout(() => {
      const samples = renderProceduralSoundEffect(prompt, duration, 22050)
      const wav = encodeWavFromMonoSamples(samples, 22050)
      const blob = new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' })
      const url = URL.createObjectURL(blob)
      const now = Date.now()

      const item: StudioGenerationItem = {
        id: `sfx-${now}`,
        type: 'sfx',
        source: 'studio',
        text: prompt.trim(),
        voiceName: 'Pictura Sound FX',
        voiceAvatar: '/images/album-abuja-rain.jpg',
        model: 'Pictura SFX',
        format: 'wav',
        audioUrl: url,
        durationSec: duration,
        provider: 'studio-dsp',
        createdAt: formatShortTimestamp(now),
        timestamp: now,
      }
      setLatestItem(item)
      onGenerated(item)
      setGenerating(false)
      toast.success('Sound effect ready')
    }, 220)
  }

  return (
    <div className="w-full space-y-5">
      <form onSubmit={handleGenerate} className="rounded-[26px] border border-border bg-card p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-foreground">Sound Effects</h2>
          <p className="text-sm text-muted-foreground">
            Generate clean ambient loops, acoustic cues, and foley textures in seconds.
          </p>
        </div>

        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe your sound effect (e.g. Gentle rain on glass with warm thunder)..."
          className="w-full rounded-2xl border border-border bg-background p-4 text-sm sm:text-base text-foreground focus:outline-none focus:border-primary"
        />

        <div className="flex flex-wrap gap-2">
          {SFX_PROMPTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setPrompt(preset)}
              className="rounded-xl border border-border bg-secondary/40 px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary transition-colors text-left"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border pt-4">
          <div className="flex items-center gap-3">
            <label htmlFor="sfx-duration" className="text-xs font-medium text-muted-foreground">
              Duration
            </label>
            <select
              id="sfx-duration"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="h-10 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground"
            >
              <option value={3}>3 seconds</option>
              <option value={4}>4 seconds</option>
              <option value={6}>6 seconds</option>
              <option value={8}>8 seconds</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <AudioLines className="h-4 w-4" />}
            <span>Generate Sound</span>
          </button>
        </div>
      </form>

      {latestItem && latestItem.audioUrl && (
        <div className="rounded-[22px] border border-border bg-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{latestItem.text}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {latestItem.durationSec}s WAV · {latestItem.createdAt}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenPlayer(latestItem)}
              className="h-10 rounded-full bg-foreground px-4 text-xs font-semibold text-background flex items-center gap-2 hover:opacity-90"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Open Player</span>
            </button>
            <a
              href={latestItem.audioUrl}
              download={`pictura-sfx-${latestItem.id}.wav`}
              className="h-10 rounded-full border border-border bg-background px-4 text-xs font-medium text-foreground flex items-center gap-1.5 hover:bg-secondary"
            >
              <Download className="h-3.5 w-3.5" />
              <span>WAV</span>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

/* 4. STEM SPLITTER STUDIO (Real Web Audio DSP Vocal + Instrumental Stem Separation) */
export function StemSplitterStudio({
  onStemSaved,
}: {
  onStemSaved: (item: StudioGenerationItem) => void
}) {
  const [sourceName, setSourceName] = useState<string>('')
  const [processing, setProcessing] = useState(false)
  const [stems, setStems] = useState<{ vocalsUrl: string; instUrl: string } | null>(null)

  const processSamples = (monoSamples: Float32Array, sampleRate: number, label: string) => {
    const { vocals, instrumental } = splitAudioBufferIntoStems(monoSamples, sampleRate)
    const vocalsWav = encodeWavFromMonoSamples(vocals, sampleRate)
    const instWav = encodeWavFromMonoSamples(instrumental, sampleRate)
    const vocalsUrl = URL.createObjectURL(new Blob([vocalsWav.buffer as ArrayBuffer], { type: 'audio/wav' }))
    const instUrl = URL.createObjectURL(new Blob([instWav.buffer as ArrayBuffer], { type: 'audio/wav' }))
    setStems({ vocalsUrl, instUrl })
    setSourceName(label)

    const now = Date.now()
    onStemSaved({
      id: `stem-${now}`,
      type: 'stem',
      source: 'studio',
      text: `Split stems from ${label} (Vocals & Accompaniment)`,
      voiceName: 'Stem Splitter',
      voiceAvatar: '/images/album-jollof-brass.jpg',
      model: 'Pictura Stems',
      format: 'wav',
      audioUrl: vocalsUrl,
      provider: 'studio-dsp',
      createdAt: formatShortTimestamp(now),
      timestamp: now,
    })
    toast.success('Stems separated cleanly')
  }

  const handleFileChange = async (file: File | null) => {
    if (!file) return
    setProcessing(true)
    try {
      const arrayBuf = await file.arrayBuffer()
      const ctx = new AudioContext()
      const decoded = await ctx.decodeAudioData(arrayBuf)
      const channel = decoded.getChannelData(0)
      processSamples(channel, decoded.sampleRate, file.name)
      await ctx.close().catch(() => {})
    } catch {
      toast.error('Could not decode audio file. Try MP3 or WAV.')
    } finally {
      setProcessing(false)
    }
  }

  const handleUseDemoTrack = () => {
    setProcessing(true)
    setTimeout(() => {
      const sampleRate = 22050
      const duration = 4
      const mix = new Float32Array(sampleRate * duration)
      for (let i = 0; i < mix.length; i++) {
        const t = i / sampleRate
        const vocalFormant = Math.sin(2 * Math.PI * 520 * t) * 0.35 + Math.sin(2 * Math.PI * 1040 * t) * 0.18
        const bassAndPad = Math.sin(2 * Math.PI * 95 * t) * 0.38
        mix[i] = Math.max(-0.95, Math.min(0.95, vocalFormant + bassAndPad))
      }
      processSamples(mix, sampleRate, 'Studio Vocal Demo.wav')
      setProcessing(false)
    }, 240)
  }

  return (
    <div className="w-full space-y-5">
      <div className="rounded-[26px] border border-border bg-card p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-foreground">Stem Splitter</h2>
          <p className="text-sm text-muted-foreground">
            Isolate clean speech vocals from music and background ambience with one upload.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <label className="w-full sm:flex-1 h-12 rounded-full border border-border bg-background px-5 flex items-center justify-center gap-2 text-sm font-medium text-foreground hover:bg-secondary cursor-pointer transition-colors">
            <Upload className="h-4 w-4 text-muted-foreground" />
            <span>{sourceName ? `Replace: ${sourceName}` : 'Upload Audio File'}</span>
            <input
              type="file"
              accept="audio/*"
              className="sr-only"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
            />
          </label>
          <button
            type="button"
            onClick={handleUseDemoTrack}
            disabled={processing}
            className="h-12 w-full sm:w-auto rounded-full bg-foreground text-background px-6 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            {processing ? 'Separating...' : 'Try Studio Sample'}
          </button>
        </div>

        {stems && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {[
              { label: 'Vocals Stem', url: stems.vocalsUrl, filename: 'vocals-stem.wav' },
              { label: 'Accompaniment Stem', url: stems.instUrl, filename: 'instrumental-stem.wav' },
            ].map((stem) => (
              <div
                key={stem.label}
                className="rounded-2xl border border-border bg-background p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">{stem.label}</span>
                  <Disc3 className="h-4 w-4 text-primary" />
                </div>
                <audio controls src={stem.url} className="w-full h-9" />
                <a
                  href={stem.url}
                  download={stem.filename}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-full border border-border bg-card text-xs font-semibold text-foreground hover:bg-secondary"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download {stem.label}</span>
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* 5. AUDIOBOOKS MULTI-TRACK PROJECT STUDIO */
export function AudiobooksStudio({
  voices,
  projects,
  onSaveProject,
}: {
  voices: VoicePersona[]
  projects: AudiobookProject[]
  onSaveProject: (proj: AudiobookProject) => void
}) {
  const [title, setTitle] = useState(projects[0]?.title || 'Chapter 1: Morning Over Lagos')
  const [blocks, setBlocks] = useState<AudiobookBlock[]>(
    projects[0]?.blocks || [
      {
        id: 'blk-1',
        speakerName: voices[0]?.name || 'Kofi Mensah',
        voiceId: voices[0]?.id || '',
        voiceAvatar: voices[0]?.avatar || '',
        emotion: '[calm]',
        text: 'Dawn brushed across the terracotta rooftops before the harbor ferries began their run.',
      },
      {
        id: 'blk-2',
        speakerName: voices[1]?.name || 'Min-ji Park',
        voiceId: voices[1]?.id || voices[0]?.id || '',
        voiceAvatar: voices[1]?.avatar || voices[0]?.avatar || '',
        emotion: '[soft]',
        text: 'She opened her notebook and marked the coordinates in warm ink.',
      },
    ]
  )

  const addBlock = () => {
    const v = voices[blocks.length % voices.length] || voices[0]
    setBlocks((prev) => [
      ...prev,
      {
        id: `blk-${Date.now()}`,
        speakerName: v.name,
        voiceId: v.id,
        voiceAvatar: v.avatar,
        emotion: '[calm]',
        text: '',
      },
    ])
  }

  const handleSave = () => {
    const cleanBlocks = blocks.filter((b) => b.text.trim().length > 0)
    if (!title.trim() || cleanBlocks.length === 0) {
      toast.error('Add a project title and at least one chapter line.')
      return
    }
    const project: AudiobookProject = {
      id: `proj-${Date.now()}`,
      title: title.trim(),
      updatedAt: formatShortTimestamp(Date.now()),
      blocks: cleanBlocks,
    }
    onSaveProject(project)
    toast.success(`Project "${project.title}" saved`)
  }

  return (
    <div className="w-full space-y-5">
      <div className="rounded-[26px] border border-border bg-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
              <BookOpen className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Audiobook Timeline</h2>
              <p className="text-xs text-muted-foreground">
                Combine speakers, emotion tags, and chapters into one multi-track script.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="h-10 rounded-full bg-foreground px-5 text-xs font-semibold text-background hover:opacity-90 whitespace-nowrap"
          >
            Save Project
          </button>
        </div>

        <div>
          <label htmlFor="audiobook-title" className="block text-xs font-medium text-muted-foreground mb-1.5">
            Project title
          </label>
          <input
            id="audiobook-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-11 rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground focus:outline-none focus:border-primary"
          />
        </div>

        <div className="space-y-3">
          {blocks.map((block, index) => (
            <div
              key={block.id}
              className="rounded-2xl border border-border bg-background p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    Track {index + 1}
                  </span>
                  <select
                    value={block.voiceId}
                    onChange={(e) => {
                      const nextVoice = voices.find((v) => v.id === e.target.value)
                      if (!nextVoice) return
                      setBlocks((prev) =>
                        prev.map((b) =>
                          b.id === block.id
                            ? {
                                ...b,
                                voiceId: nextVoice.id,
                                speakerName: nextVoice.name,
                                voiceAvatar: nextVoice.avatar,
                              }
                            : b
                        )
                      )
                    }}
                    className="h-8 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground"
                  >
                    {voices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={block.emotion}
                    onChange={(e) =>
                      setBlocks((prev) =>
                        prev.map((b) => (b.id === block.id ? { ...b, emotion: e.target.value } : b))
                      )
                    }
                    className="h-8 rounded-full border border-border bg-card px-3 font-mono text-xs text-primary"
                  >
                    <option value="[calm]">[calm]</option>
                    <option value="[soft]">[soft]</option>
                    <option value="[whisper]">[whisper]</option>
                    <option value="[dramatic]">[dramatic]</option>
                    <option value="[emphasis]">[emphasis]</option>
                  </select>
                </div>

                {blocks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setBlocks((prev) => prev.filter((b) => b.id !== block.id))}
                    aria-label="Remove track block"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-[#D94F3D]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <textarea
                rows={2}
                value={block.text}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b) => (b.id === block.id ? { ...b, text: e.target.value } : b))
                  )
                }
                placeholder="Write chapter dialogue or narration..."
                className="w-full rounded-xl border border-border bg-card p-3 text-sm text-foreground focus:outline-none focus:border-primary"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addBlock}
          className="w-full h-11 rounded-full border border-dashed border-border bg-background text-xs font-semibold text-foreground hover:border-primary flex items-center justify-center gap-2 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Chapter Track</span>
        </button>
      </div>
    </div>
  )
}

/* 6. GENERATION HISTORY & ASSET LIBRARY VIEW (Matches Screenshot 6 cleanly) */
export function GenerationHistoryView({
  mode,
  items,
  onOpenPlayer,
  onOpenMore,
  onNavigateTts,
}: {
  mode: 'history' | 'library'
  items: StudioGenerationItem[]
  onOpenPlayer: (item: StudioGenerationItem) => void
  onOpenMore: (item: StudioGenerationItem) => void
  onNavigateTts: () => void
}) {
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | StudioGenerationType>('all')
  const [sourceFilter, setSourceFilter] = useState<'all' | 'studio' | 'saved'>(
    mode === 'library' ? 'saved' : 'all'
  )
  const [gridView, setGridView] = useState(false)

  // These two drawer destinations share the same mounted component. Do not
  // carry Library's forced "saved" filter into Generation History.
  useEffect(() => {
    setSourceFilter(mode === 'library' ? 'saved' : 'all')
  }, [mode])

  const effectiveSource = mode === 'library' ? 'saved' : sourceFilter
  const groups = filterAndGroupGenerations(items, query, typeFilter, effectiveSource)

  return (
    <div className="space-y-5">
      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search generations"
          className="w-full h-11 rounded-full border border-border bg-card pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
        />
      </div>

      {/* Filter Row: [All v] [All sources v]   [Saved] [Layout] */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <select
              aria-label="Filter by generation type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | StudioGenerationType)}
              className="h-9 appearance-none rounded-full border border-border bg-card pl-4 pr-8 text-xs font-medium text-foreground cursor-pointer focus:outline-none focus:border-primary"
            >
              <option value="all">All</option>
              <option value="tts">Text to Speech</option>
              <option value="clone">Voice Cloning</option>
              <option value="sfx">Sound Effects</option>
              <option value="stem">Stem Splitter</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {mode === 'history' && (
            <div className="relative">
              <select
                aria-label="Filter by source"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value as 'all' | 'studio' | 'saved')}
                className="h-9 appearance-none rounded-full border border-border bg-card pl-4 pr-8 text-xs font-medium text-foreground cursor-pointer focus:outline-none focus:border-primary"
              >
                <option value="all">All sources</option>
                <option value="studio">Studio</option>
                <option value="saved">Saved to Assets</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {mode === 'history' && (
            <button
              type="button"
              onClick={() => setSourceFilter((prev) => (prev === 'saved' ? 'all' : 'saved'))}
              aria-label="Show saved assets"
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                sourceFilter === 'saved'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card text-foreground hover:bg-secondary'
              }`}
            >
              <FolderCheck className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setGridView((prev) => !prev)}
            aria-label="Toggle layout view"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-secondary transition-colors"
          >
            {gridView ? <List className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Grouped Results */}
      {groups.length === 0 ? (
        <div className="rounded-[24px] border border-border bg-card p-10 text-center space-y-4">
          <p className="text-base font-semibold text-foreground">
            {mode === 'library' ? 'No saved assets yet' : 'No matching generations found'}
          </p>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {mode === 'library'
              ? 'Use "Save to Assets" on any audio generation to organize your favorite clips here.'
              : 'Create expressive speech, sound effects, or stem splits to see your studio timeline.'}
          </p>
          <button
            type="button"
            onClick={onNavigateTts}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-xs font-semibold text-background hover:opacity-90"
          >
            <span>Open Text to Speech</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group.label} className="space-y-3">
              <div className="flex items-baseline gap-2">
                <h3 className="text-lg font-semibold text-foreground">{group.label}</h3>
                <span className="text-xs text-muted-foreground font-mono tabular-nums">
                  · {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className={gridView ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-4'}>
                {group.items.map((item) => {
                  const segments = parseExpressiveTokens(item.text)
                  return (
                    <div key={item.id} className="space-y-2">
                      {/* Main Transcript Card (Matches Screenshot 6) */}
                      <div className="rounded-[24px] border border-border bg-card p-5 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {item.voiceAvatar ? (
                              <img
                                src={item.voiceAvatar}
                                alt={item.voiceName}
                                referrerPolicy="no-referrer"
                                className="h-8 w-8 rounded-full object-cover object-top shrink-0"
                              />
                            ) : (
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary">
                                <Mic className="h-4 w-4" />
                              </span>
                            )}
                            <span className="text-xs font-semibold text-foreground truncate">
                              {item.voiceName}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onOpenPlayer(item)}
                              aria-label={`Play ${item.voiceName} generation`}
                              className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background hover:bg-primary transition-colors"
                            >
                              <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenMore(item)}
                              aria-label={`More actions for ${item.voiceName}`}
                              className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-secondary/80 transition-colors"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* Rich Transcript Preview with Inline Tags */}
                        <button
                          type="button"
                          onClick={() => onOpenPlayer(item)}
                          className="block w-full text-left text-sm leading-relaxed text-foreground line-clamp-5"
                        >
                          {segments.map((seg, i) =>
                            seg.kind === 'tag' ? (
                              <span
                                key={i}
                                className="inline-block font-mono text-[11px] bg-secondary text-primary px-1.5 py-0.5 rounded mx-0.5"
                              >
                                {seg.value}
                              </span>
                            ) : (
                              <span key={i}>{seg.value}</span>
                            )
                          )}
                        </button>

                        {/* Terracotta Dotted Progress Strip at Card Base */}
                        <div className="flex items-center justify-between gap-1.5 pt-2" aria-hidden="true">
                          {Array.from({ length: 24 }).map((_, dotIdx) => (
                            <span
                              key={dotIdx}
                              className={`h-1 w-1 rounded-full ${
                                dotIdx < 6 ? 'bg-primary' : 'bg-primary/45'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="px-1">
                        <p className="text-sm font-medium text-foreground truncate">{item.text}</p>
                        <p className="text-xs text-muted-foreground">
                          {getGenerationTypeLabel(item.type)} · {item.createdAt}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
