'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Play, Pause, ArrowRight, AudioLines, Mic, Captions, Languages, BookOpen, Film } from 'lucide-react'
import {
  CURATED_VOICE_PERSONAS,
  VOICE_LANGUAGES,
  stripEmotionTagsForBrowserSpeech,
  type VoicePersona,
} from '@/lib/fish-audio'
import { VoiceWorkbench } from './voice-workbench'
import {
  DottedWaveform,
  TtsArchitectureSvg,
  SttArchitectureSvg,
  VoiceCloneArchitectureSvg,
} from './voice-waveform-svg'

export function VoiceLanding() {
  const [voices, setVoices] = useState<VoicePersona[]>(CURATED_VOICE_PERSONAS)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(CURATED_VOICE_PERSONAS[0].id)
  const [fishConfigured, setFishConfigured] = useState<boolean | null>(null)
  const [playingCardId, setPlayingCardId] = useState<string | null>(null)
  const previewAudioRef = useRef<HTMLAudioElement | null>(null)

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

    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause()
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const handlePlayShowcaseVoice = async (persona: VoicePersona) => {
    if (playingCardId === persona.id) {
      previewAudioRef.current?.pause()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      setPlayingCardId(null)
      return
    }

    setPlayingCardId(persona.id)
    setSelectedVoiceId(persona.id)

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: persona.sampleScript,
          referenceId: persona.referenceId,
          model: 's3-pro',
          format: 'mp3',
        }),
      })

      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const audio = new Audio(url)
        previewAudioRef.current = audio
        audio.onended = () => {
          setPlayingCardId(null)
          URL.revokeObjectURL(url)
        }
        audio.onerror = () => setPlayingCardId(null)
        await audio.play()
        return
      }
    } catch {
      // Fall through to instant browser preview
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(
        stripEmotionTagsForBrowserSpeech(persona.sampleScript)
      )
      utterance.pitch = persona.pitch
      utterance.rate = persona.rate
      utterance.onend = () => setPlayingCardId(null)
      utterance.onerror = () => setPlayingCardId(null)
      window.speechSynthesis.speak(utterance)
    } else {
      setPlayingCardId(null)
    }
  }

  const spotlightPersonas = CURATED_VOICE_PERSONAS.slice(0, 4)

  return (
    <div className="min-h-screen bg-background text-foreground pt-20 pb-20">
      {/* HERO SECTION */}
      <section className="mx-auto max-w-5xl px-5 sm:px-6 text-center space-y-4">
        <div className="space-y-3">
          <p className="text-sm font-medium text-primary">
            Pictura Voice · S3 Pro Real-Time Engine
          </p>
          <h1
            className="mx-auto max-w-3xl font-semibold tracking-tight text-foreground leading-[1.08]"
            style={{
              fontSize: 'clamp(2.125rem, 4vw, 3.25rem)',
              textWrap: 'balance',
            }}
          >
            The most expressive, emotionally controllable real-time voice model
          </h1>
          <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-muted-foreground">
            Five seconds is easy. Five minutes is the test. Pictura Voice captures the rhythm,
            breath, and emotion of every conversation — from text-to-speech and instant voice
            cloning to multi-speaker transcription.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/voice-studio"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-6 h-10 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            Open Voice Workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/developers/signup"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 h-10 text-sm font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap shrink-0"
          >
            Create free account
          </Link>
        </div>
      </section>

      {/* INTERACTIVE 3-TAB WORKBENCH */}
      <section id="workbench" className="mx-auto max-w-5xl px-5 sm:px-6 mt-8">
        <VoiceWorkbench
          voices={voices}
          selectedVoiceId={selectedVoiceId}
          onSelectVoice={setSelectedVoiceId}
          onVoiceCloned={(newVoice) => setVoices((prev) => [newVoice, ...prev])}
          fishConfigured={fishConfigured}
        />
      </section>

      {/* EXPRESSIVE VOICE SHOWCASE CARDS */}
      <section className="mx-auto max-w-6xl px-5 sm:px-6 mt-24 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Voices that hold character from first word to last
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Audition expressive personas across support, documentary storytelling, podcasts, and long-form narration.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {spotlightPersonas.map((persona) => {
            const playing = playingCardId === persona.id
            return (
              <div
                key={persona.id}
                className="rounded-2xl border border-border bg-card p-5 sm:p-6 flex flex-col justify-between gap-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={persona.avatar}
                      alt={`${persona.name} — ${persona.role}`}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 rounded-2xl object-cover object-top shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-foreground truncate">
                        {persona.role}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {persona.name} · {persona.traits.join(' · ')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlayShowcaseVoice(persona)}
                    aria-label={playing ? `Pause ${persona.name}` : `Play ${persona.name} sample`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90 transition-opacity"
                  >
                    {playing ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4 ml-0.5" />
                    )}
                  </button>
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  &ldquo;{persona.sampleScript}&rdquo;
                </p>

                <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
                  <DottedWaveform active={playing} bars={24} />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVoiceId(persona.id)
                      document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' })
                    }}
                    className="text-xs font-medium text-primary hover:underline whitespace-nowrap shrink-0"
                  >
                    Use voice
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* DIVERSE CREATOR COLLAGE — ALL SKIN TONES & CULTURES */}
      <section className="mx-auto max-w-6xl px-5 sm:px-6 mt-24 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Every voice, every culture, every story
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Built for global creators across continents, accents, and generations. Select any speaker to load their persona into the workbench.
            </p>
          </div>
          <Link
            href="/voice-studio"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline whitespace-nowrap shrink-0"
          >
            Explore full library
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {CURATED_VOICE_PERSONAS.map((persona) => {
            const isSelected = selectedVoiceId === persona.id
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => {
                  setSelectedVoiceId(persona.id)
                  document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' })
                }}
                className={`group text-left rounded-2xl border bg-card overflow-hidden transition-colors ${
                  isSelected ? 'border-primary' : 'border-border hover:border-foreground/40'
                }`}
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-secondary">
                  <img
                    src={persona.avatar}
                    alt={`${persona.name}, ${persona.role}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-3 space-y-0.5">
                  <p className="text-sm font-semibold text-foreground truncate">{persona.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{persona.role}</p>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* CORE CAPABILITIES & ARCHITECTURE (FLAT 2x2 GRID) */}
      <section className="mx-auto max-w-6xl px-5 sm:px-6 mt-24 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Engineered for real-time audio production
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Low-latency REST infrastructure for studio speech synthesis, instant voice cloning, and long-form transcription.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 1: TTS */}
          <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
            <TtsArchitectureSvg />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-foreground">
                <AudioLines className="h-4 w-4 text-primary" />
                <h3 className="text-lg font-semibold">Text to Speech</h3>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Control pacing, whispers, laughter, and emotional emphasis directly inline with S3 Pro and sub-150ms streaming latency.
              </p>
            </div>
          </div>

          {/* Card 2: STT */}
          <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
            <SttArchitectureSvg />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-foreground">
                <Captions className="h-4 w-4 text-primary" />
                <h3 className="text-lg font-semibold">Speech to Text</h3>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Transcribe recordings and podcasts up to 60 minutes with accurate punctuation, speaker turns, and word-level timestamps.
              </p>
            </div>
          </div>

          {/* Card 3: Instant Voice Cloning */}
          <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
            <VoiceCloneArchitectureSvg />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-foreground">
                <Mic className="h-4 w-4 text-primary" />
                <h3 className="text-lg font-semibold">Instant Voice Cloning</h3>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Record or upload 15–30 seconds of clean speech to generate a private reusable studio voice reference immediately.
              </p>
            </div>
          </div>

          {/* Card 4: Multilingual Support */}
          <div className="rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-5">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-2">
              {VOICE_LANGUAGES.slice(0, 8).map((lang) => (
                <div
                  key={lang.code}
                  className="rounded-xl border border-border bg-background px-3 py-2.5 text-center"
                >
                  <p className="text-xs font-semibold text-foreground truncate">{lang.nativeName}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{lang.label}</p>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-foreground">
                <Languages className="h-4 w-4 text-primary" />
                <h3 className="text-lg font-semibold text-foreground">Multilingual by Default</h3>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Generate natural speech across 30+ languages and switch seamlessly mid-sentence while preserving speaker identity.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* USE CASES */}
      <section className="mx-auto max-w-6xl px-5 sm:px-6 mt-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-border bg-secondary/40 p-6 sm:p-8 space-y-3">
            <Film className="h-5 w-5 text-primary" />
            <h3 className="text-xl font-semibold text-foreground">Video Voiceovers &amp; Creators</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Pair Pictura visual generation with natural human voiceovers for explainers, reels, documentaries, and international dubbing without studio booking delays.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-secondary/40 p-6 sm:p-8 space-y-3">
            <BookOpen className="h-5 w-5 text-primary" />
            <h3 className="text-xl font-semibold text-foreground">Audiobooks &amp; Voice Agents</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Sustain consistent character tone across multi-hour chapters or build responsive customer support voice agents using the same API key.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
