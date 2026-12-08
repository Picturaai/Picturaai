'use client'

import React, { useState, useEffect } from 'react'
import { VoiceSheet } from './voice-studio-primitives'
import {
  X,
  Share2,
  Pencil,
  RotateCcw,
  Download,
  FolderPlus,
  Trash2,
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  Play,
  Pause,
  Smile,
  MessageSquareText,
  Code2,
  ArrowRight,
  Tag,
} from 'lucide-react'
import type { FishAudioFormat, FishTtsModel, VoicePersona } from '@/lib/fish-audio'
import type { StudioGenerationItem } from '@/lib/voice-studio-utils'

/* 1. MORE ACTIONS SHEET (Matches Screenshot 3: Share, Edit, Recreate, Download, Save to Assets, Delete) */
interface MoreActionsSheetProps {
  item: StudioGenerationItem | null
  onClose: () => void
  onShare: (item: StudioGenerationItem) => void
  onEdit: (item: StudioGenerationItem) => void
  onRecreate: (item: StudioGenerationItem) => void
  onDownload: (item: StudioGenerationItem) => void
  onToggleSave: (item: StudioGenerationItem) => void
  onDelete: (item: StudioGenerationItem) => void
}

export function MoreActionsSheet({
  item,
  onClose,
  onShare,
  onEdit,
  onRecreate,
  onDownload,
  onToggleSave,
  onDelete,
}: MoreActionsSheetProps) {
  if (!item) return null

  return (
    <VoiceSheet open={true} onClose={onClose} title="More actions" className="sm:max-w-md overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-card text-foreground p-6 space-y-2 shadow-xl">
        <div className="flex items-center justify-between pb-2">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">More actions</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close actions menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-border/50">
          <button
            type="button"
            onClick={() => {
              onShare(item)
              onClose()
            }}
            className="w-full flex items-center gap-3.5 py-3.5 px-2 text-sm font-medium text-foreground hover:bg-secondary/50 rounded-xl transition-colors"
          >
            <Share2 className="h-4 w-4 text-muted-foreground" />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onEdit(item)
              onClose()
            }}
            className="w-full flex items-center gap-3.5 py-3.5 px-2 text-sm font-medium text-foreground hover:bg-secondary/50 rounded-xl transition-colors"
          >
            <Pencil className="h-4 w-4 text-muted-foreground" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onRecreate(item)
              onClose()
            }}
            className="w-full flex items-center gap-3.5 py-3.5 px-2 text-sm font-medium text-foreground hover:bg-secondary/50 rounded-xl transition-colors"
          >
            <RotateCcw className="h-4 w-4 text-muted-foreground" />
            <span>Recreate</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onDownload(item)
              onClose()
            }}
            className="w-full flex items-center gap-3.5 py-3.5 px-2 text-sm font-medium text-foreground hover:bg-secondary/50 rounded-xl transition-colors"
          >
            <Download className="h-4 w-4 text-muted-foreground" />
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleSave(item)
              onClose()
            }}
            className="w-full flex items-center justify-between py-3.5 px-2 text-sm font-medium text-foreground hover:bg-secondary/50 rounded-xl transition-colors"
          >
            <span className="flex items-center gap-3.5">
              <FolderPlus className="h-4 w-4 text-muted-foreground" />
              <span>{item.savedToAssets ? 'Remove from Assets' : 'Save to Assets'}</span>
            </span>
            {item.savedToAssets && <Check className="h-4 w-4 text-primary" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onDelete(item)
              onClose()
            }}
            className="w-full flex items-center gap-3.5 py-3.5 px-2 text-sm font-medium text-[#D94F3D] hover:bg-destructive/5 rounded-xl transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>
        </div>
    </VoiceSheet>
  )
}

/* 2. TTS SETTINGS & HISTORY SHEET (Matches Screenshot 4: [Settings | History], Voice, + Add another voice, Model, Pill Audio Controls) */
interface TtsSettingsSheetProps {
  open: boolean
  initialTab?: 'settings' | 'history'
  onClose: () => void
  selectedVoice: VoicePersona
  secondaryVoice: VoicePersona | null
  onOpenVoicePicker: (target: 'primary' | 'secondary') => void
  onRemoveSecondaryVoice: () => void
  model: FishTtsModel
  onChangeModel: (m: FishTtsModel) => void
  format: FishAudioFormat
  onChangeFormat: (f: FishAudioFormat) => void
  volume: number
  onChangeVolume: (v: number) => void
  speed: number
  onChangeSpeed: (s: number) => void
  history: StudioGenerationItem[]
  onPlayItem: (item: StudioGenerationItem) => void
  onLoadItemIntoEditor: (item: StudioGenerationItem) => void
}

function PillSlider({
  id,
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string
  label: string
  valueDisplay: string
  min: number
  max: number
  step: number
  value: number
  onChange: (val: number) => void
}) {
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)))
  return (
    <div className="voice-pill-slider relative h-12 w-full rounded-full bg-secondary/70 border border-border overflow-hidden select-none">
      {/* Filled Capsule Track with Grip Handle Visual */}
      <div
        className="voice-pill-slider-fill pointer-events-none absolute inset-y-0 left-0 rounded-full bg-card border-r border-border flex items-center justify-end pr-2.5 transition-all duration-75"
        style={{ width: `${ratio * 100}%` }}
      >
        <span className="flex items-center gap-[2px] text-muted-foreground/70" aria-hidden="true">
          <span className="h-3 w-[1.5px] rounded-full bg-current" />
          <span className="h-3 w-[1.5px] rounded-full bg-current" />
          <span className="h-3 w-[1.5px] rounded-full bg-current" />
        </span>
      </div>

      {/* Label + Numeric Readout */}
      <div className="pointer-events-none relative z-10 flex h-full items-center justify-between px-4 text-sm">
        <label htmlFor={id} className="font-medium text-foreground pl-1">
          {label}
        </label>
        <span className="font-mono text-xs sm:text-sm font-medium tabular-nums text-foreground">
          {valueDisplay}
        </span>
      </div>

      {/* Interactive Native Range Overlay */}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueDisplay}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  )
}

export function TtsSettingsSheet({
  open,
  initialTab = 'settings',
  onClose,
  selectedVoice,
  secondaryVoice,
  onOpenVoicePicker,
  onRemoveSecondaryVoice,
  model,
  onChangeModel,
  format,
  onChangeFormat,
  volume,
  onChangeVolume,
  speed,
  onChangeSpeed,
  history,
  onPlayItem,
  onLoadItemIntoEditor,
}: TtsSettingsSheetProps) {
  const [sheetTab, setSheetTab] = useState<'settings' | 'history'>(initialTab)

  useEffect(() => {
    setSheetTab(initialTab)
  }, [initialTab, open])

  if (!open) return null

  return (
    <VoiceSheet open={true} onClose={onClose} title="Voice workspace settings and history" className="sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-card text-foreground shadow-xl overflow-hidden">
        {/* Top Segmented Tabs + Close */}
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3 border-b border-border/60">
          <div className="flex-1 grid grid-cols-2 rounded-full bg-secondary p-1">
            <button
              type="button"
              aria-pressed={sheetTab === 'settings'}
              onClick={() => setSheetTab('settings')}
              className={`h-9 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                sheetTab === 'settings'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Settings
            </button>
            <button
              type="button"
              aria-pressed={sheetTab === 'history'}
              onClick={() => setSheetTab('history')}
              className={`h-9 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                sheetTab === 'history'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              History
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {sheetTab === 'settings' ? (
            <>
              {/* Voice Selector Group */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Voice</p>
                <div className="rounded-2xl border border-border bg-background overflow-hidden divide-y divide-border">
                  <button
                    type="button"
                    onClick={() => onOpenVoicePicker('primary')}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={selectedVoice.avatar}
                        alt={selectedVoice.name}
                        referrerPolicy="no-referrer"
                        className="h-7 w-7 rounded-full object-cover object-top shrink-0"
                      />
                      <span className="text-sm font-semibold text-foreground truncate">
                        {selectedVoice.name}
                      </span>
                    </div>
                    <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                  </button>

                  {secondaryVoice ? (
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onOpenVoicePicker('secondary')}
                        className="flex items-center gap-3 min-w-0 text-left flex-1"
                      >
                        <img
                          src={secondaryVoice.avatar}
                          alt={secondaryVoice.name}
                          referrerPolicy="no-referrer"
                          className="h-7 w-7 rounded-full object-cover object-top shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {secondaryVoice.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">Co-speaker</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={onRemoveSecondaryVoice}
                        aria-label="Remove co-speaker voice"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenVoicePicker('secondary')}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border">
                        <Plus className="h-3.5 w-3.5" />
                      </span>
                      <span>Add another voice</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Model Selector */}
              <div className="space-y-2">
                <label htmlFor="sheet-model-select" className="block text-sm font-medium text-foreground">
                  Model
                </label>
                <div className="relative">
                  <select
                    id="sheet-model-select"
                    value={model}
                    onChange={(e) => onChangeModel(e.target.value as FishTtsModel)}
                    className="w-full h-12 appearance-none rounded-full border border-border bg-background pl-4 pr-10 text-sm font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="s3-pro">Pictura Voice S3 Pro — Creative</option>
                    <option value="s2.1-pro">Pictura S2.1 Pro — Balanced</option>
                    <option value="s2-pro">Pictura S2 Pro — Multi-Speaker</option>
                    <option value="s1">Pictura S1 — Classic</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </div>
              </div>

              {/* Output Format */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Format</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['mp3', 'wav', 'opus'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => onChangeFormat(fmt)}
                      className={`h-10 rounded-full border text-xs font-semibold uppercase tracking-wide transition-colors ${
                        format === fmt
                          ? 'border-foreground bg-foreground text-background'
                          : 'border-border bg-background text-foreground hover:bg-secondary'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Audio Controls — Tactile Pill Sliders matching Reference Screenshot 4 */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-foreground">Audio Controls</p>
                <PillSlider
                  id="sheet-volume-slider"
                  label="Volume"
                  valueDisplay={`${volume > 0 ? '+' : ''}${volume} dB`}
                  min={-20}
                  max={20}
                  step={1}
                  value={volume}
                  onChange={onChangeVolume}
                />
                <PillSlider
                  id="sheet-speed-slider"
                  label="Speed"
                  valueDisplay={`${speed.toFixed(1)}x`}
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={speed}
                  onChange={onChangeSpeed}
                />
              </div>
            </>
          ) : (
            <div className="space-y-2.5">
              {history.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  Your recent audio generations will appear here.
                </p>
              ) : (
                history.slice(0, 12).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{item.text}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.voiceName} · {item.createdAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPlayItem(item)}
                        aria-label={`Play ${item.voiceName}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onLoadItemIntoEditor(item)
                          onClose()
                        }}
                        aria-label="Load script into editor"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
    </VoiceSheet>
  )
}

/* 3. EXPRESSIVE SPEECH GUIDE SHEET (Matches Screenshot 10: Speech bubble demos + 3 points + Try It Now ->) */
interface ExpressionGuideSheetProps {
  open: boolean
  onClose: () => void
  onUseExample: (sampleText: string) => void
}

const GUIDE_EXAMPLES = [
  {
    tag: '[sigh]',
    text: "Take a breath. We can start again.",
    full: "[sigh] Take a breath. We can start again.",
    align: 'left' as const,
  },
  {
    tag: '[warm and relaxed, like talking to an old friend]',
    text: "I saved you a seat.",
    full: "[warm and relaxed, like talking to an old friend] I saved you a seat.",
    align: 'right' as const,
  },
  {
    tag: '<whisper>',
    closeTag: '</whisper>',
    text: 'The story starts here.',
    full: '<whisper> The story starts here. </whisper>',
    align: 'left' as const,
  },
]

export function ExpressionGuideSheet({
  open,
  onClose,
  onUseExample,
}: ExpressionGuideSheetProps) {
  if (!open) return null

  return (
    <VoiceSheet open={true} onClose={onClose} title="Pictura S3 Pro expressive guide" className="sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-card text-foreground p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 text-center pl-8">
            <h3 className="text-xl font-semibold tracking-tight text-foreground">
              Direct the delivery
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Small cues. More character.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clickable Expressive Dialogue Cards */}
        <div className="space-y-3">
          {GUIDE_EXAMPLES.map((ex, idx) => (
            <div
              key={idx}
              className={`flex ${ex.align === 'right' ? 'justify-end' : 'justify-start'}`}
            >
              <button
                type="button"
                onClick={() => {
                  onUseExample(ex.full)
                  onClose()
                }}
                className="max-w-[92%] text-left rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-relaxed hover:border-primary transition-colors"
              >
                <span className="font-mono text-xs bg-secondary px-1.5 py-0.5 rounded text-primary mr-1.5">
                  {ex.tag}
                </span>
                <span className="text-foreground font-medium">{ex.text}</span>
                {ex.closeTag && (
                  <span className="font-mono text-xs bg-secondary px-1.5 py-0.5 rounded text-primary ml-1.5">
                    {ex.closeTag}
                  </span>
                )}
              </button>
            </div>
          ))}
        </div>

        {/* 3 Feature Rows */}
        <div className="space-y-4 pt-1">
          <div className="flex items-start gap-3">
            <Smile className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">Add a little performance</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                Add a sound, emotion, or pause right where you want it inside square brackets.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MessageSquareText className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">Describe it in your own words</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                Try natural-language directions, beyond preset tags, to shape delivery tone.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Code2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">Choose exactly which words change</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                Paired tags like &lt;whisper&gt;...&lt;/whisper&gt; direct only the words inside.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-12 rounded-full bg-foreground text-background text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
          >
            <span>Try It Now</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-center text-xs text-muted-foreground">
            Need a starting point? <Tag className="inline h-3 w-3 text-primary" /> Auto Tag adds directions to your script.
          </p>
        </div>
    </VoiceSheet>
  )
}

/* 4. VOICE PICKER SHEET */
interface VoicePickerSheetProps {
  open: boolean
  title?: string
  voices: VoicePersona[]
  selectedId?: string
  playingVoiceId: string | null
  onSelect: (voice: VoicePersona) => void
  onAudition: (voice: VoicePersona) => void
  onClose: () => void
}

export function VoicePickerSheet({
  open,
  title = 'Select Voice',
  voices,
  selectedId,
  playingVoiceId,
  onSelect,
  onAudition,
  onClose,
}: VoicePickerSheetProps) {
  const [query, setQuery] = useState('')

  if (!open) return null

  const filtered = voices.filter((v) => {
    if (!query.trim()) return true
    const q = query.toLowerCase()
    return (
      v.name.toLowerCase().includes(q) ||
      v.role.toLowerCase().includes(q) ||
      v.traits.some((t) => t.toLowerCase().includes(q))
    )
  })

  return (
    <VoiceSheet open={true} onClose={onClose} title={title} className="sm:max-w-lg max-h-[84vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-card text-foreground shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border/60">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice picker"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search voices..."
              className="w-full h-10 rounded-full border border-border bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-2">
          {filtered.length === 0 && <p role="status" className="py-8 text-center text-sm text-muted-foreground">No voices match “{query}”. Try a name or style.</p>}
          {filtered.map((voice) => {
            const active = voice.id === selectedId
            const playing = playingVoiceId === voice.id
            return (
              <div
                key={voice.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-colors ${
                  active ? 'border-primary bg-primary/5' : 'border-border bg-background hover:bg-secondary/40'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelect(voice)
                    onClose()
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <img
                    src={voice.avatar}
                    alt={voice.name}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-full object-cover object-top shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{voice.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {voice.role} · {voice.accent}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onAudition(voice)}
                  aria-label={playing ? `Pause ${voice.name}` : `Preview ${voice.name}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground hover:border-primary"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current ml-0.5" />}
                </button>
              </div>
            )
          })}
        </div>
    </VoiceSheet>
  )
}
