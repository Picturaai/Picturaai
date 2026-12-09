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
} from './voice-studio-icons'
import { toast } from 'sonner'
import type { VoicePersona } from '@/lib/fish-audio'
import {
  type StudioGenerationItem,
  type StudioGenerationType,
  type AudiobookProject,
  type AudiobookBlock,
  type CloneDraft,

  filterAndGroupGenerations,
  getGenerationTypeLabel,
  renderProceduralSoundEffect,
  encodeWavFromMonoSamples,
  splitAudioBufferIntoStems,
  formatShortTimestamp,
} from '@/lib/voice-studio-utils'

/** A pill that is as wide as its current label; the native select sits invisibly on top. */
function PillSelect<T extends string>({
  label, value, options, onChange,
}: {
  label: string
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (next: T) => void
}) {
  const current = options.find((o) => o.value === value) ?? options[0]
  return (
    <span className="voice-pill-select">
      <span className="voice-pill-select-value" aria-hidden="true">{current.label}</span>
      <ChevronDown className="voice-pill-select-chevron" aria-hidden="true" />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </span>
  )
}

/* 1. CREATE VOICE (refs 132327, 132332): method cards, then clone drafts. */
function SlotRing({ used, total }: { used: number; total: number }) {
  const ratio = total > 0 ? Math.min(1, used / total) : 0
  const r = 7.5
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 20 20" className="voice-slot-ring" aria-hidden="true">
      <circle cx="10" cy="10" r={r} fill="none" stroke="var(--border)" strokeWidth="2.5" />
      <circle cx="10" cy="10" r={r} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round"
        strokeDasharray={`${Math.max(ratio * c, 0.01)} ${c}`} transform="rotate(-90 10 10)" />
    </svg>
  )
}

export function VoiceMethodPicker({
  onSelectInstantClone,
  onSelectVoiceLibrary,
  clonedCount = 0,
  libraryCount = 0,
  drafts = [],
  onContinueDraft,
  onDeleteDraft,
}: {
  onSelectInstantClone: () => void
  onSelectVoiceLibrary: () => void
  /** Voices in the library that are the user's own clones, and the library size. */
  clonedCount?: number
  libraryCount?: number
  drafts?: CloneDraft[]
  onContinueDraft?: (draft: CloneDraft) => void
  onDeleteDraft?: (draft: CloneDraft) => void
}) {
  return (
    <div className="voice-methods voice-surface">
      <h2 className="voice-methods-title">Pick a method</h2>

      <div className="voice-method-grid">
        <button type="button" onClick={onSelectInstantClone} className="voice-method-card">
          <span className="voice-method-name">Instant Voice Clone</span>
          <span className="voice-method-desc">Upload or record 10–30s, clone it instantly.</span>
          <span className="voice-method-chips">
            <span className="voice-method-chip">~1min</span>
            <span className="voice-method-chip">Best for your recordings</span>
          </span>
          <span className="voice-method-slots">
            <SlotRing used={clonedCount} total={libraryCount} />
            {clonedCount}/{libraryCount} voices are your clones
          </span>
          <span className="voice-method-art" aria-hidden="true">
            <svg viewBox="0 0 280 120" fill="none">
              <path d="M72 95 C72 80 80 74 86 70 C83 66 80 61 81 53 C82 43 89 37 97 38 C105 39 109 45 109 53 C109 59 107 64 104 68 C109 73 114 81 114 95 Z" fill="var(--border)" />
              <path d="M168 95 C168 80 174 72 179 68 C176 63 175 56 176 48 C178 37 187 30 198 31 C209 32 216 41 215 53 C214 60 211 65 207 69 C214 74 220 82 220 95 Z" fill="var(--primary)" />
              <ellipse cx="141" cy="60" rx="18" ry="46" stroke="var(--primary)" strokeOpacity="0.35" strokeWidth="1.2" />
              <path d="M110 60h3M116 60h2M121 60h3M160 60h3M166 60h2M171 60h3" stroke="var(--muted-foreground)" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="141" cy="60" r="10" fill="var(--foreground)" />
              <path d="M137 60 H145 M142.5 57.5 L145.5 60 L142.5 62.5" stroke="var(--card)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>

        <button type="button" onClick={onSelectVoiceLibrary} className="voice-method-card">
          <span className="voice-method-name">Find a voice</span>
          <span className="voice-method-desc">Preview a narrator from the library.</span>
          <span className="voice-method-chips">
            <span className="voice-method-chip">~15s</span>
            <span className="voice-method-chip">Best for new characters</span>
          </span>
          <span className="voice-method-art voice-method-art--find" aria-hidden="true">
            <span className="voice-method-find-left">
              <span className="voice-method-prompt">
                <span className="voice-method-prompt-letter">T</span>
                <span className="voice-method-prompt-lines"><span /><span /></span>
              </span>
              <svg viewBox="0 0 56 34" className="voice-method-arrow-curve" fill="none">
                <path d="M6 3 C6 18, 16 25, 44 24 M37 17 L45 24 L37 31" stroke="var(--border)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="voice-method-disc">
              <img src="/images/album-palm-wine.jpg" alt="" referrerPolicy="no-referrer" />
              <span className="voice-method-disc-wave">
                {[8, 14, 22, 12, 26, 18, 10, 16, 8].map((h, i) => <span key={i} style={{ height: h }} />)}
              </span>
              <span className="voice-method-disc-play"><Play className="h-3.5 w-3.5 fill-current ml-0.5" /></span>
            </span>
          </span>
        </button>
      </div>

      {drafts.length > 0 && (
        <section className="voice-drafts" aria-label="Voice clone drafts">
          <h3 className="voice-drafts-title">Voice Clone Drafts</h3>
          <ul className="voice-drafts-list">
            {drafts.map((draft) => (
              <li key={draft.id} className="voice-draft-row">
                <span className="voice-draft-avatar" aria-hidden="true"><Mic className="h-5 w-5" /></span>
                <span className="voice-draft-name">{draft.title || 'Draft Voice'}</span>
                <button type="button" className="voice-draft-continue" onClick={() => onContinueDraft?.(draft)}>Continue</button>
                <button type="button" className="voice-circle-button voice-circle-button--outline"
                  aria-label={`Delete draft ${draft.title || 'Draft Voice'}`} onClick={() => onDeleteDraft?.(draft)}>
                  <Trash2 className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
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
    <div className={`voice-history ${gridView ? 'is-compact' : ''}`}>
      <label className="voice-search">
        <Search className="voice-search-icon" />
        <span className="sr-only">Search generations</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search generations"
        />
      </label>

      <div className="voice-history-filters">
        <PillSelect
          label="Filter by generation type"
          value={typeFilter}
          onChange={(next) => setTypeFilter(next)}
          options={[
            { value: 'all', label: 'All' },
            { value: 'tts', label: 'Text to Speech' },
            { value: 'clone', label: 'Voice Cloning' },
            { value: 'sfx', label: 'Sound Effects' },
            { value: 'stem', label: 'Stem Splitter' },
          ]}
        />
        {mode === 'history' && (
          <PillSelect
            label="Filter by source"
            value={sourceFilter}
            onChange={(next) => setSourceFilter(next)}
            options={[
              { value: 'all', label: 'All sources' },
              { value: 'studio', label: 'Studio' },
              { value: 'saved', label: 'Saved to Assets' },
            ]}
          />
        )}
        <span className="flex-1" aria-hidden="true" />
        {mode === 'history' && (
          <button
            type="button"
            onClick={() => setSourceFilter((prev) => (prev === 'saved' ? 'all' : 'saved'))}
            aria-label="Show saved assets"
            aria-pressed={sourceFilter === 'saved'}
            className={`voice-circle-button voice-circle-button--outline ${sourceFilter === 'saved' ? 'text-primary' : ''}`}
          >
            <FolderCheck className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setGridView((prev) => !prev)}
          aria-label={gridView ? 'Show large cards' : 'Show compact grid'}
          className="voice-circle-button voice-circle-button--outline"
        >
          {gridView ? <List className="h-5 w-5" /> : <LayoutGrid className="h-5 w-5" />}
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="voice-empty-card">
          <AudioLines className="voice-empty-icon" />
          <h3>{mode === 'library' ? 'No saved assets yet' : 'No matching generations'}</h3>
          <p>
            {mode === 'library'
              ? 'Use Save to Assets on any generation to keep your favourite clips here.'
              : 'Create speech, sound effects or stem splits and they will appear here.'}
          </p>
          <button type="button" onClick={onNavigateTts} className="voice-ink-pill voice-ink-pill--lg">
            <span>Open Text to Speech</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.label} className="voice-history-group" aria-label={group.label}>
            <h3 className="voice-history-date">
              {group.label}
              <span> · {group.items.length} {group.items.length === 1 ? 'item' : 'items'}</span>
            </h3>
            <div className="voice-history-grid">
              {group.items.map((item) => (
                <article key={item.id} className="voice-history-item">
                  <div className="voice-history-card">
                    <div className="voice-history-card-head">
                      {item.voiceAvatar ? (
                        <img src={item.voiceAvatar} alt={item.voiceName} referrerPolicy="no-referrer" />
                      ) : (
                        <span className="voice-history-row-fallback"><Mic className="h-3.5 w-3.5" /></span>
                      )}
                      <span className="flex-1" />
                      <button
                        type="button"
                        onClick={() => onOpenPlayer(item)}
                        aria-label={`Play ${item.voiceName} generation`}
                        className="voice-history-action"
                      >
                        <span><Play className="h-3.5 w-3.5 fill-current ml-0.5" /></span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenMore(item)}
                        aria-label={`More actions for ${item.voiceName}`}
                        className="voice-history-action"
                      >
                        <span><MoreHorizontal className="h-4 w-4" /></span>
                      </button>
                    </div>
                    <button type="button" onClick={() => onOpenPlayer(item)} className="voice-history-text">
                      {item.text}
                    </button>
                    <div className="voice-history-band" aria-hidden="true">
                      {Array.from({ length: 24 }).map((_, dotIdx) => <span key={dotIdx} />)}
                    </div>
                  </div>
                  <p className="voice-history-title" title={item.text}>{item.text}</p>
                  <p className="voice-history-source">{getGenerationTypeLabel(item.type)}</p>
                </article>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
