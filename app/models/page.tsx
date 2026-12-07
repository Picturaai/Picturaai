'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  AudioLines,
  Brush,
  Building2,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Cpu,
  Download,
  ExternalLink,
  FileAudio,
  FileImage,
  Film,
  Headphones,
  Layers,
  Maximize,
  Mic,
  Music,
  Palette,
  Pause,
  Play,
  Radio,
  Ratio,
  Users,
  Wand2,
} from 'lucide-react'
import { Navbar } from '@/components/pictura/navbar'
import { Footer } from '@/components/pictura/footer'
import { OpenSourceBanner } from '@/components/pictura/open-source-banner'
import { PicturaIcon } from '@/components/pictura/pictura-logo'
import { SOUND_TRACKS, type SoundTrack } from '@/components/pictura/picturasound-showcase'
import { useGeoPricing } from '@/hooks/use-geo-pricing'

const fadeIn = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
}

type ModelTab = 'pi-1.5-turbo' | 'picturasound-v1' | 'pi-1.0'

export default function ModelsPage() {
  const { country, formatModelPrice, starterCreditsFormatted } = useGeoPricing()
  const [activeModel, setActiveModel] = useState<ModelTab>('pi-1.5-turbo')
  const [tracks, setTracks] = useState<SoundTrack[]>(SOUND_TRACKS)
  const [activeTrackIndex, setActiveTrackIndex] = useState(0)
  const [playingAudio, setPlayingAudio] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    let active = true
    fetch('/api/showcase-tracks', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.tracks) && data.tracks.length > 0) {
          setTracks(data.tracks)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const currentTrack = tracks[activeTrackIndex] || tracks[0]

  const toggleSamplePlay = () => {
    const el = audioRef.current
    if (!el) return
    if (el.paused) {
      el.play().catch(() => {})
    } else {
      el.pause()
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Flat Warm Editorial Hero */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-5xl px-4 pt-28 pb-16 sm:pt-36 sm:pb-20">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            transition={{ duration: 0.45 }}
            className="text-center"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 mb-7">
              <Cpu className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium tracking-wide uppercase text-foreground">
                Pictura Model Collection
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground mb-5 text-balance leading-tight">
              Image &amp; <span className="text-primary">Audio</span> Generation Models
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto mb-9 text-balance">
              Purpose-built visual and music synthesis models for creative teams and developers in {country.name} — starting at {formatModelPrice('pi-1.0')}/image for pi-1.0 and {formatModelPrice('pi-1.5-turbo')}/image for pi-1.5 Turbo.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/studio"
                prefetch={false}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Try in Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/api-docs"
                prefetch={false}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-card text-foreground text-sm font-semibold hover:bg-secondary/60 transition-colors"
              >
                API Documentation
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Model Selector Tabs */}
      <section className="sticky top-16 z-40 border-b border-border bg-background">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex gap-1.5 py-2.5 overflow-x-auto">
            {[
              { id: 'pi-1.5-turbo' as const, name: 'pi-1.5-turbo', badge: 'Latest', isAudio: false },
              { id: 'picturasound-v1' as const, name: 'picturasound-v1', badge: 'Beta', isAudio: true },
              { id: 'pi-1.0' as const, name: 'pi-1.0', badge: null, isAudio: false },
            ].map((model) => {
              const isSelected = activeModel === model.id
              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => setActiveModel(model.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap border ${
                    isSelected
                      ? 'border-primary/35 bg-primary/10 text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-card'
                  }`}
                >
                  {model.isAudio ? (
                    <AudioLines className={`h-4 w-4 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                  ) : (
                    <PicturaIcon size={16} className={isSelected ? 'text-primary' : 'text-muted-foreground'} />
                  )}
                  <span>{model.name}</span>
                  {model.badge && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-semibold rounded ${
                        model.badge === 'Beta'
                          ? 'bg-foreground text-background'
                          : 'bg-primary text-primary-foreground'
                      }`}
                    >
                      {model.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Model Details - pi-1.5-turbo */}
      {activeModel === 'pi-1.5-turbo' && (
        <div>
          <section className="py-12 sm:py-16">
            <div className="mx-auto max-w-5xl px-4">
              <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <PicturaIcon size={20} className="text-primary" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-foreground">Pictura pi-1.5-turbo</h2>
                        <span className="rounded-md bg-primary/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                          {formatModelPrice('pi-1.5-turbo')} / image
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">Our fastest and most capable image model · $0.30 USD base</p>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
                    pi-1.5-turbo delivers frontier performance for image generation with 2x faster inference,
                    higher fidelity outputs, and improved prompt understanding. Built on an optimized diffusion
                    backbone with enhanced attention mechanisms for better compositional understanding.
                  </p>

                  <div className="space-y-2 mb-5">
                    {[
                      'Up to 2048x2048 resolution output',
                      '2x faster generation than pi-1.0',
                      'Enhanced detail and texture quality',
                      'Improved prompt adherence and accuracy',
                      'Better handling of complex compositions',
                      'Consistent style across generations',
                    ].map((feature, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        <span className="text-xs text-foreground">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <Link
                    href="/studio"
                    prefetch={false}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                  >
                    Try pi-1.5-turbo now
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="overflow-hidden rounded-2xl border border-border bg-[#161210]">
                  <div className="relative aspect-square">
                    <Image
                      src="/images/model-sample-turbo.jpg"
                      alt="pi-1.5-turbo sample output"
                      fill
                      sizes="(min-width: 1024px) 480px, 100vw"
                      className="object-cover"
                      priority
                    />
                  </div>
                  <div className="border-t border-white/10 px-4 py-3 text-[#F5EFE8]">
                    <p className="text-[11px] font-mono text-[#B7A99B]">Generated with pi-1.5-turbo</p>
                    <p className="mt-0.5 text-xs font-medium">&ldquo;Hyperrealistic mountain landscape at golden hour&rdquo;</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="py-12 sm:py-16 border-t border-border bg-card/40">
            <div className="mx-auto max-w-5xl px-4">
              <div className="text-center mb-10">
                <h2 className="text-2xl font-bold text-foreground mb-3">Use Cases</h2>
                <p className="text-sm text-muted-foreground max-w-xl mx-auto">
                  pi-1.5-turbo excels across a wide range of creative and commercial applications
                </p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    icon: Brush,
                    title: 'Creative Design',
                    description: 'Generate concept art, illustrations, and creative assets with precise control over style and composition.',
                  },
                  {
                    icon: Camera,
                    title: 'Product Photography',
                    description: 'Create photorealistic product shots, lifestyle imagery, and commercial photography at scale.',
                  },
                  {
                    icon: Palette,
                    title: 'Brand Assets',
                    description: 'Produce consistent brand imagery, social media content, and marketing materials.',
                  },
                  {
                    icon: Layers,
                    title: 'Rapid Prototyping',
                    description: 'Quickly iterate on visual concepts and ideas before committing to full production.',
                  },
                  {
                    icon: Users,
                    title: 'Personalization',
                    description: 'Generate personalized visuals for user experiences and targeted content.',
                  },
                  {
                    icon: Building2,
                    title: 'Enterprise Workflows',
                    description: 'Integrate into existing pipelines with our API for automated content generation.',
                  },
                ].map((useCase, i) => (
                  <div
                    key={i}
                    className="p-5 rounded-2xl border border-border bg-background hover:border-primary/40 transition-colors"
                  >
                    <useCase.icon className="h-5 w-5 text-primary mb-3" />
                    <h3 className="font-semibold text-foreground mb-1.5">{useCase.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{useCase.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="py-12 sm:py-16 border-t border-border">
            <div className="mx-auto max-w-5xl px-4">
              <div className="text-center mb-10">
                <h2 className="text-2xl font-bold text-foreground mb-3">Technical Specifications</h2>
                <p className="text-sm text-muted-foreground max-w-xl mx-auto">
                  Detailed specifications for developers and technical teams
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { icon: Maximize, label: 'Max Resolution', value: '2048 x 2048', sublabel: 'pixels' },
                  { icon: Clock, label: 'Generation Time', value: '~3-5s', sublabel: 'average' },
                  { icon: FileImage, label: 'Output Formats', value: 'PNG, JPG', sublabel: 'supported' },
                  { icon: Ratio, label: 'Aspect Ratios', value: '1:1, 16:9, 9:16', sublabel: 'available' },
                ].map((spec, i) => (
                  <div key={i} className="p-4 rounded-2xl border border-border bg-card text-center">
                    <spec.icon className="h-4 w-4 text-primary mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground mb-1">{spec.label}</p>
                    <p className="text-sm sm:text-base font-bold text-foreground">{spec.value}</p>
                    <p className="text-[10px] text-muted-foreground">{spec.sublabel}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 p-5 rounded-2xl border border-border bg-card">
                <h3 className="font-semibold text-foreground mb-4">API Integration</h3>
                <div className="bg-[#191512] text-[#F2EAE0] rounded-xl p-4 font-mono text-xs overflow-x-auto">
                  <pre className="whitespace-pre-wrap break-all sm:whitespace-pre sm:break-normal">
{`curl -X POST https://picturaai.sbs/api/v1/generate \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "pi-1.5-turbo",
    "prompt": "A serene Japanese garden at dawn",
    "size": "1024x1024"
  }'`}
                  </pre>
                </div>
                <Link
                  href="/api-docs"
                  prefetch={false}
                  className="inline-flex items-center gap-2 mt-4 text-sm font-semibold text-primary hover:underline"
                >
                  View full API documentation
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Model Details - PicturaSound v1 (Beta) */}
      {activeModel === 'picturasound-v1' && (
        <div>
          <audio
            ref={audioRef}
            src={currentTrack.src}
            preload="metadata"
            onPlay={() => setPlayingAudio(true)}
            onPause={() => setPlayingAudio(false)}
            onEnded={() => setPlayingAudio(false)}
          />

          <section className="py-12 sm:py-16">
            <div className="mx-auto max-w-5xl px-4">
              <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/12 flex items-center justify-center text-primary">
                      <AudioLines className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-foreground">PicturaSound v1</h2>
                        <span className="rounded-md bg-foreground px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-background">
                          Beta
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">Text-to-Audio Music &amp; Vocal Synthesis</p>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
                    PicturaSound v1 is our generative audio foundation model — now in public Beta. Compose expressive vocals, Afrobeats, Amapiano, Highlife, indie pop, and studio instrumentals directly from a single natural-language prompt.
                  </p>

                  <div className="space-y-2 mb-5">
                    {[
                      '44.1 kHz full stereo music & vocal synthesis',
                      'Prompt-level control over genre, BPM, mood, and instrumentation',
                      'Rich vocal phrasing alongside crisp percussion and live guitar beds',
                      'Admin-curated showcase samples continuously updated during Beta',
                      'REST API endpoint at POST /api/v1/audio/generate',
                    ].map((feature, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        <span className="text-xs text-foreground">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href="/developers/dashboard"
                      prefetch={false}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                    >
                      Get API access
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/#picturasound"
                      prefetch={false}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                    >
                      Hear full showcase on Home
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Live Playable Sample Card synced with Admin Tracks */}
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  <div className="p-5 border-b border-border flex items-center justify-between">
                    <span className="font-mono text-xs uppercase tracking-wider text-primary">
                      Live Beta Preview
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {currentTrack.vibe} · {currentTrack.bpm} BPM
                    </span>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl border border-border bg-secondary">
                        <img
                          src={currentTrack.cover}
                          alt={currentTrack.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-semibold text-foreground truncate">
                          {currentTrack.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                          &ldquo;{currentTrack.prompt}&rdquo;
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={toggleSamplePlay}
                        className="inline-flex h-10 flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-foreground px-4 text-xs font-medium text-background hover:opacity-90 transition-opacity"
                      >
                        {playingAudio ? (
                          <>
                            <Pause className="h-3.5 w-3.5 fill-current" />
                            <span>Pause sample</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>Play sample</span>
                          </>
                        )}
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {tracks.slice(0, 4).map((t, idx) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setActiveTrackIndex(idx)
                              setPlayingAudio(false)
                              if (audioRef.current) {
                                audioRef.current.pause()
                                audioRef.current.currentTime = 0
                              }
                            }}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                              idx === activeTrackIndex
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-background text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {t.vibe}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="py-12 sm:py-16 border-t border-border bg-card/40">
            <div className="mx-auto max-w-5xl px-4">
              <div className="text-center mb-10">
                <h2 className="text-2xl font-bold text-foreground mb-3">Audio Use Cases</h2>
                <p className="text-sm text-muted-foreground max-w-xl mx-auto">
                  Built for musicians, studios, filmmakers, and developer applications
                </p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    icon: Mic,
                    title: 'Vocal Demos & Hooks',
                    description: 'Draft full vocal hooks, harmonies, and melodic top-lines in seconds from text prompts.',
                  },
                  {
                    icon: Music,
                    title: 'Afrobeats & Global Rhythms',
                    description: 'Generate authentic groove pockets across Afrobeats, Amapiano, Highlife, Pop, and Soul.',
                  },
                  {
                    icon: Film,
                    title: 'Commercial & Film Scoring',
                    description: 'Score trailers, brand reels, and short-form edits with clean stereo stems.',
                  },
                  {
                    icon: Radio,
                    title: 'Creator & Podcast Beds',
                    description: 'Produce copyright-safe intro themes and ambient transitions tailored to your show.',
                  },
                  {
                    icon: Headphones,
                    title: 'Interactive Game Audio',
                    description: 'Create adaptive soundtracks and mood-matched loops via API calls.',
                  },
                  {
                    icon: Cpu,
                    title: 'API Audio Workflows',
                    description: 'Embed text-to-audio generation directly into apps with Pictura REST v1.',
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="p-5 rounded-2xl border border-border bg-background hover:border-primary/40 transition-colors"
                  >
                    <item.icon className="h-5 w-5 text-primary mb-3" />
                    <h3 className="font-semibold text-foreground mb-1.5">{item.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="py-12 sm:py-16 border-t border-border">
            <div className="mx-auto max-w-5xl px-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { icon: AudioLines, label: 'Sample Rate', value: '44.1 kHz', sublabel: 'stereo master' },
                  { icon: Clock, label: 'Generation Time', value: '~6-12s', sublabel: 'beta average' },
                  { icon: FileAudio, label: 'Output Formats', value: 'MP3, WAV', sublabel: 'supported' },
                  { icon: Music, label: 'Release Stage', value: 'Public Beta', sublabel: 'active tuning' },
                ].map((spec, i) => (
                  <div key={i} className="p-4 rounded-2xl border border-border bg-card text-center">
                    <spec.icon className="h-4 w-4 text-primary mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground mb-1">{spec.label}</p>
                    <p className="text-sm sm:text-base font-bold text-foreground">{spec.value}</p>
                    <p className="text-[10px] text-muted-foreground">{spec.sublabel}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 p-5 rounded-2xl border border-border bg-card">
                <h3 className="font-semibold text-foreground mb-4">API Integration</h3>
                <div className="bg-[#191512] text-[#F2EAE0] rounded-xl p-4 font-mono text-xs overflow-x-auto">
                  <pre className="whitespace-pre-wrap break-all sm:whitespace-pre sm:break-normal">
{`curl -X POST https://picturaai.sbs/api/v1/audio/generate \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "picturasound-v1",
    "prompt": "Sunlit Afrobeats groove with talking drums and warm electric piano",
    "bpm": 108
  }'`}
                  </pre>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Model Details - pi-1.0 */}
      {activeModel === 'pi-1.0' && (
        <div>
          <section className="py-12 sm:py-16">
            <div className="mx-auto max-w-5xl px-4">
              <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center">
                      <PicturaIcon size={20} className="text-muted-foreground" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-foreground">Pictura pi-1.0</h2>
                        <span className="rounded-md bg-primary/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                          {formatModelPrice('pi-1.0')} / image
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">Our foundational image model · $0.10 USD base</p>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
                    pi-1.0 is our original release model, offering reliable image generation with good
                    quality outputs. While pi-1.5-turbo offers improved performance, pi-1.0 remains
                    available for users who prefer consistency with existing workflows.
                  </p>

                  <div className="space-y-2 mb-5">
                    {[
                      'Up to 1024x1024 resolution output',
                      'Stable and reliable generation',
                      'Good for general-purpose imagery',
                      'Consistent results across runs',
                    ].map((feature, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                        <span className="text-xs text-foreground">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-xl bg-secondary/50 border border-border">
                    <p className="text-xs text-muted-foreground">
                      <strong className="text-foreground">Recommendation:</strong> For best results, we recommend
                      using pi-1.5-turbo which offers significant improvements in quality and speed.
                    </p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-border bg-[#161210]">
                  <div className="relative aspect-square">
                    <Image
                      src="/images/model-sample-pi10.jpg"
                      alt="pi-1.0 sample output"
                      fill
                      sizes="(min-width: 1024px) 480px, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="border-t border-white/10 px-4 py-3 text-[#F5EFE8]">
                    <p className="text-[11px] font-mono text-[#B7A99B]">Generated with pi-1.0</p>
                    <p className="mt-0.5 text-xs font-medium">&ldquo;Mountain landscape at golden hour&rdquo;</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="py-12 sm:py-16 border-t border-border bg-card/40">
            <div className="mx-auto max-w-5xl px-4">
              <h2 className="text-2xl font-bold text-foreground mb-8 text-center">Technical Specifications</h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { icon: Maximize, label: 'Max Resolution', value: '1024 x 1024', sublabel: 'pixels' },
                  { icon: Clock, label: 'Generation Time', value: '~5-8s', sublabel: 'average' },
                  { icon: FileImage, label: 'Output Formats', value: 'PNG, JPG', sublabel: 'supported' },
                  { icon: Ratio, label: 'Aspect Ratios', value: '1:1', sublabel: 'available' },
                ].map((spec, i) => (
                  <div key={i} className="p-4 rounded-2xl border border-border bg-background text-center">
                    <spec.icon className="h-4 w-4 text-muted-foreground mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground mb-1">{spec.label}</p>
                    <p className="text-sm sm:text-base font-bold text-foreground">{spec.value}</p>
                    <p className="text-[10px] text-muted-foreground">{spec.sublabel}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Comparison Table */}
      <section className="py-12 sm:py-16 border-t border-border">
        <div className="mx-auto max-w-5xl px-4">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-foreground mb-3">Model Comparison</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto">
              Choose the right visual or audio model for your workflow
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-sm min-w-[520px]">
              <thead>
                <tr className="border-b border-border bg-secondary/40">
                  <th className="text-left py-3.5 px-4 font-semibold text-foreground">Capability</th>
                  <th className="text-center py-3.5 px-4 font-semibold text-muted-foreground">pi-1.0</th>
                  <th className="text-center py-3.5 px-4 font-semibold text-primary">pi-1.5-turbo</th>
                  <th className="text-center py-3.5 px-4 font-semibold text-foreground">
                    picturasound-v1 <span className="ml-1 rounded bg-foreground px-1.5 py-0.5 text-[10px] text-background">Beta</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  { feature: 'Modality', pi10: 'Text to Image', pi15: 'Text to Image', sound: 'Text to Audio' },
                  { feature: `API Price (${country.currency})`, pi10: `${formatModelPrice('pi-1.0')} / img`, pi15: `${formatModelPrice('pi-1.5-turbo')} / img`, sound: `${formatModelPrice('picturasound-v1')} / track` },
                  { feature: 'Output Quality', pi10: '1024px', pi15: '2048px', sound: '44.1 kHz Stereo' },
                  { feature: 'Generation Speed', pi10: '5-8 seconds', pi15: '3-5 seconds', sound: '6-12 seconds' },
                  { feature: 'Vocals & Music', pi10: '—', pi15: '—', sound: 'Full Vocals & Stems' },
                  { feature: 'Prompt Steering', pi10: 'Standard', pi15: 'Advanced', sound: 'Genre, Mood & BPM' },
                  { feature: 'REST API Access', pi10: 'Yes', pi15: 'Yes', sound: 'Yes (Beta)' },
                ].map((row, i) => (
                  <tr key={i} className="border-b border-border/60 last:border-b-0">
                    <td className="py-3 px-4 font-medium text-foreground">{row.feature}</td>
                    <td className="py-3 px-4 text-center text-muted-foreground">{row.pi10}</td>
                    <td className="py-3 px-4 text-center text-foreground font-medium">{row.pi15}</td>
                    <td className="py-3 px-4 text-center text-primary font-medium">{row.sound}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Availability & Pricing */}
      <section className="py-12 sm:py-16 border-t border-border bg-card/40">
        <div className="mx-auto max-w-5xl px-4">
          <div className="grid sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
            <div className="p-5 rounded-2xl border border-border bg-background">
              <div className="flex items-center gap-2 mb-3">
                <Wand2 className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Studio Access</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Use Pictura image models directly in our web studio with zero setup.
              </p>
              <p className="text-2xl font-bold text-foreground mb-1">Free</p>
              <p className="text-xs text-muted-foreground mb-4">Included for creators</p>
              <Link
                href="/studio"
                prefetch={false}
                className="inline-flex items-center justify-center w-full gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Open Studio
              </Link>
            </div>

            <div className="p-5 rounded-2xl border border-primary/35 bg-[#F6EFE4] dark:bg-primary/[0.08]">
              <div className="flex items-center gap-2 mb-3">
                <Cpu className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Developer API</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Integrate pi-1.0 ({formatModelPrice('pi-1.0')}), pi-1.5-turbo ({formatModelPrice('pi-1.5-turbo')}), and PicturaSound v1 with one API key.
              </p>
              <p className="text-2xl font-bold text-foreground mb-1">{starterCreditsFormatted} free</p>
              <p className="text-xs text-muted-foreground mb-4">Starter credits for {country.name} ($15 USD eq.) · Never expire</p>
              <Link
                href="/developers/dashboard"
                prefetch={false}
                className="inline-flex items-center justify-center w-full gap-2 px-4 py-2 rounded-xl bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Open Developer Platform
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 sm:py-16 border-t border-border">
        <div className="mx-auto max-w-5xl px-4">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground mb-3">Ready to create?</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
              Start building with Pictura visual and audio models today.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/studio"
                prefetch={false}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Open Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/api-docs"
                prefetch={false}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-card text-foreground text-sm font-semibold hover:bg-secondary/60 transition-colors"
              >
                <Download className="h-4 w-4" />
                API Documentation
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="px-6 pb-16">
        <OpenSourceBanner description="The routing, prompting, and serving code behind every Pictura model is public on GitHub. Read how a model is called, or open a pull request to improve it." />
      </div>
      <Footer />
    </div>
  )
}
