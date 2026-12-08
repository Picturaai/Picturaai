'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  ArrowRight,
  AudioLines,
  Check,
  Cpu,
  Film,
  Image as ImageIcon,
  Layers,
  MapPin,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react'
import { Navbar } from '@/components/pictura/navbar'
import { Footer } from '@/components/pictura/footer'
import { OpenSourceBanner } from '@/components/pictura/open-source-banner'
import { useGeoPricing } from '@/hooks/use-geo-pricing'
import {
  MODEL_PRICES_NGN,
  NGN_PER_USD,
  STARTER_CREDITS_USD,
  UTILITY_PRICES_NGN,
  formatLocalAmount,
  getUtilityLocalPrice,
} from '@/lib/pricing'

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay: i * 0.06 },
  }),
}

const STUDIO_FEATURES = [
  'Text-to-Image & Image-to-Image in Pictura Studio',
  'Full-resolution PNG & JPG downloads',
  'No credit card required to start',
  'Safe and moderated generation pipeline',
  'Direct access to pi-1.0 & pi-1.5-turbo previews',
]

const MODEL_TIERS = [
  {
    id: 'pi-1.0',
    name: 'Pictura pi-1.0',
    category: 'Image · Foundational',
    ngn: MODEL_PRICES_NGN['pi-1.0'],
    unit: 'per image',
    resolution: 'Up to 1024 × 1024',
    latency: '4–6s',
    highlight: false,
    icon: ImageIcon,
    note: 'Balanced compositions, reliable prompt adherence, cost-efficient high-volume workloads.',
  },
  {
    id: 'pi-1.5-turbo',
    name: 'Pictura pi-1.5 Turbo',
    category: 'Image · Flagship',
    ngn: MODEL_PRICES_NGN['pi-1.5-turbo'],
    unit: 'per image',
    resolution: 'Up to 2048 × 2048',
    latency: '2–5s',
    highlight: true,
    icon: Layers,
    note: 'Photorealistic studio imagery, product shots, 2x faster inference & enhanced micro-detail.',
  },
  {
    id: 'picturasound-v1',
    name: 'Pictura Audio & Voice',
    category: 'Audio · Music & Speech',
    ngn: MODEL_PRICES_NGN['picturasound-v1'],
    unit: 'per audio',
    resolution: '44.1 kHz Stereo / S3 Pro',
    latency: '3–10s',
    highlight: false,
    icon: AudioLines,
    note: 'Expressive real-time speech, voice cloning, Afrobeats, Amapiano, and studio instrumentals.',
  },
  {
    id: 'pi-2.0-pro',
    name: 'Pictura pi-2.0 Pro',
    category: 'Image · Precision',
    ngn: MODEL_PRICES_NGN['pi-2.0-pro'],
    unit: 'per image',
    resolution: 'Up to 2048 × 2048',
    latency: '4–7s',
    highlight: false,
    icon: Cpu,
    note: 'Crisp in-image typography, packaging design, architectural geometry, and editorial posters.',
  },
  {
    id: 'pi-atelier',
    name: 'Pictura Atelier',
    category: 'Image · Editorial Art',
    ngn: MODEL_PRICES_NGN['pi-atelier'],
    unit: 'per image',
    resolution: 'Up to 2048 × 2048',
    latency: '4–8s',
    highlight: false,
    icon: Wand2,
    note: 'Expressive illustration, gouache, painterly concept art, and rich editorial palettes.',
  },
  {
    id: 'picturagen-v2.5',
    name: 'PicturaGen v2.5',
    category: 'Video · HD 24fps',
    ngn: MODEL_PRICES_NGN['picturagen-v2.5'],
    unit: 'per clip',
    resolution: '1280 × 720 HD',
    latency: '12–25s',
    highlight: false,
    icon: Film,
    note: 'Cinematic realistic and animated video clips from natural-language prompts.',
  },
] as const

export default function PricingPage() {
  const {
    country,
    starterCreditsFormatted,
    formatModelPrice,
  } = useGeoPricing()

  const pi10Formatted = formatModelPrice('pi-1.0')
  const pi15Formatted = formatModelPrice('pi-1.5-turbo')
  const audioFormatted = formatModelPrice('picturasound-v1')
  const starterCreditsNgn = STARTER_CREDITS_USD * NGN_PER_USD
  const pi10ImagesFromStarter = Math.floor(starterCreditsNgn / MODEL_PRICES_NGN['pi-1.0'])
  const pi15ImagesFromStarter = Math.floor(starterCreditsNgn / MODEL_PRICES_NGN['pi-1.5-turbo'])
  const audioFromStarter = Math.floor(starterCreditsNgn / MODEL_PRICES_NGN['picturasound-v1'])

  const isUsd = country.currency === 'USD'
  const isNgn = country.currency === 'NGN'

  const faqs = [
    {
      q: `How do the ${starterCreditsFormatted} free starter credits work in ${country.name}?`,
      a: `Every new developer account receives ${starterCreditsFormatted}${isUsd ? ' USD' : ` ($${STARTER_CREDITS_USD} USD equivalent)`} in free starter credits immediately upon verification. That covers up to ${pi10ImagesFromStarter.toLocaleString('en-US')} images on Pictura pi-1.0 (${pi10Formatted}/image), ${pi15ImagesFromStarter.toLocaleString('en-US')} images on Pictura pi-1.5 Turbo (${pi15Formatted}/image), or ${audioFromStarter.toLocaleString('en-US')} audio generations (${audioFormatted}/audio), and unused credits never expire.`,
    },
    {
      q: 'Why are Pictura pi-1.0, pi-1.5 Turbo, and Audio priced differently?',
      a: `Pictura pi-1.0 is our streamlined foundational image model priced at ${pi10Formatted} per image (₦1 base). Pictura pi-1.5 Turbo delivers up to 2048×2048 studio photorealism and 2x faster inference at ${pi15Formatted} per image (₦3 base). Pictura Audio & Voice synthesis is priced at ${audioFormatted} per audio (₦5 base).`,
    },
    {
      q: `Are prices shown in ${country.currency} accurate for ${country.name}?`,
      a: `Yes. Pictura automatically detects your country (${country.flag} ${country.name}) and converts all rates cleanly into ${country.currency} (${country.symbol.trim()}) using consistent exchange rates across our website, signup flow, and REST API billing engine.`,
    },
    {
      q: 'Is Pictura Studio still free to use?',
      a: `Yes! Pictura Studio remains free (${country.symbol}0) for creators during beta. Pay-as-you-go credits only apply to programmatic REST API workloads after you use your ${starterCreditsFormatted} starter allowance.`,
    },
  ]

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-28 pb-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          {/* Header & Live Country Switcher */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={0}
            variants={fadeUp}
            className="mx-auto max-w-3xl text-center"
          >
            <div className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-border bg-card px-4 py-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>
                Showing localized pricing for{' '}
                <strong className="font-semibold text-foreground">
                  {country.flag} {country.name} ({country.currency})
                </strong>
              </span>
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-5xl text-balance">
              Transparent <span className="text-primary">Model</span> Pricing
            </h1>
            <p className="mt-4 text-base text-muted-foreground leading-relaxed text-balance">
              Create free in Pictura Studio or scale with our REST API. Every new developer in{' '}
              <span className="font-medium text-foreground">{country.name}</span> starts with{' '}
              <span className="font-semibold text-primary">{starterCreditsFormatted}</span>
              {!isUsd && ` ($${STARTER_CREDITS_USD})`} in free credits — no subscription lock-in.
            </p>
          </motion.div>

          {/* Two Primary Plan Cards */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={1}
            variants={fadeUp}
            className="mt-12 grid gap-6 lg:grid-cols-2"
          >
            {/* Studio Card */}
            <div className="flex flex-col rounded-2xl border border-border bg-card p-6 sm:p-8">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Pictura Studio · Web
                </span>
                <span className="rounded-md bg-secondary px-2.5 py-1 text-[11px] font-medium text-foreground">
                  {country.demonym} Beta
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground tabular-nums">
                  {country.symbol}0
                </span>
                <span className="text-sm text-muted-foreground">/ forever in Studio</span>
              </div>
              <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed">
                Full browser access to Pictura Studio for creators in {country.name}. No card required.
              </p>

              <div className="my-6 h-px bg-border" />

              <ul className="space-y-3 flex-1">
                {STUDIO_FEATURES.map((label) => (
                  <li key={label} className="flex items-start gap-2.5 text-sm text-foreground">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/10">
                      <Check className="h-3.5 w-3.5 text-primary" />
                    </span>
                    <span>{label}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/studio"
                prefetch={false}
                className="group mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                Open Pictura Studio
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            {/* Developer API Card */}
            <div className="flex flex-col rounded-2xl border border-primary/45 bg-card p-6 sm:p-8">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Developer API · Pay-As-You-Go
                </span>
                <span className="rounded-md bg-primary/12 px-2.5 py-1 text-[11px] font-semibold text-primary">
                  {starterCreditsFormatted} Free Credits
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-2 flex-wrap">
                <span className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground tabular-nums">
                  {starterCreditsFormatted}
                </span>
                <span className="text-sm text-muted-foreground">
                  {isUsd ? 'free USD starter balance' : `free starter balance ($${STARTER_CREDITS_USD} USD)`}
                </span>
              </div>
              <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed">
                Billed strictly per successful API call in {country.currency}. Credits never expire.
              </p>

              <div className="my-6 h-px bg-border" />

              <ul className="space-y-3 flex-1">
                {[
                  `Pictura pi-1.0 at ${pi10Formatted} per image — up to ${pi10ImagesFromStarter.toLocaleString('en-US')} free images`,
                  `Pictura pi-1.5 Turbo at ${pi15Formatted} per image — up to ${pi15ImagesFromStarter.toLocaleString('en-US')} free images`,
                  `Pictura Audio & Voice at ${audioFormatted} per audio — up to ${audioFromStarter.toLocaleString('en-US')} free generations`,
                  `Instant ${starterCreditsFormatted} credit grant on signup for ${country.name} accounts`,
                  'Single Bearer API key with automatic multi-provider failover',
                ].map((label) => (
                  <li key={label} className="flex items-start gap-2.5 text-sm text-foreground">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/12">
                      <Check className="h-3.5 w-3.5 text-primary" />
                    </span>
                    <span>{label}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/developers/signup"
                  prefetch={false}
                  className="group inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Claim {starterCreditsFormatted} Credits
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/docs"
                  prefetch={false}
                  className="inline-flex h-12 items-center justify-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  Read Docs
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Per-Model Localized Pricing Grid */}
          <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            custom={2}
            variants={fadeUp}
            className="mt-20"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Per-Model API Rates · {country.flag} {country.name}
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  Compare <span className="text-primary">Model</span> Pricing
                </h2>
              </div>
              <p className="text-xs text-muted-foreground font-mono">
                {isUsd
                  ? 'Base billing currency · USD'
                  : `1 USD = ${country.symbol.trim()}${country.rateFromUsd.toLocaleString('en-US')} ${country.currency}`}
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {MODEL_TIERS.map((tier) => {
                const localFormatted = formatModelPrice(tier.id)
                const Icon = tier.icon
                return (
                  <div
                    key={tier.id}
                    className={`flex flex-col rounded-2xl border p-5 sm:p-6 bg-card ${
                      tier.highlight ? 'border-primary/50' : 'border-border'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-foreground truncate">{tier.name}</h3>
                          <p className="font-mono text-[11px] text-muted-foreground">{tier.id}</p>
                        </div>
                      </div>
                      {tier.highlight && (
                        <span className="shrink-0 rounded-md bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          Flagship
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex items-baseline gap-2">
                      <span className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
                        {localFormatted}
                      </span>
                      <span className="text-xs text-muted-foreground">{tier.unit}</span>
                    </div>
                    {!isNgn && (
                      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        ₦{tier.ngn} NGN base rate
                      </p>
                    )}

                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground flex-1">
                      {tier.note}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                      <span>{tier.resolution}</span>
                      <span className="font-mono">{tier.latency}</span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Utility Endpoints Table */}
            <div className="mt-8 overflow-x-auto rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-2 border-b border-border bg-secondary/40 px-5 py-3.5">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Utility Endpoints ({country.currency})
                </h3>
              </div>
              <table className="w-full min-w-[520px] text-left text-xs sm:text-sm">
                <thead className="border-b border-border text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Endpoint</th>
                    <th className="px-5 py-3 font-medium">Operation</th>
                    <th className="px-5 py-3 font-medium text-right">NGN Base</th>
                    <th className="px-5 py-3 font-medium text-right">
                      {country.flag} {country.currency} Price
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(
                    [
                      {
                        endpoint: 'POST /api/v1/upscale',
                        task: '2x–4x Super-Resolution Upscaling',
                        op: 'upscale' as const,
                      },
                      {
                        endpoint: 'POST /api/v1/remove-background',
                        task: 'Transparent PNG Subject Isolation',
                        op: 'remove-background' as const,
                      },
                      {
                        endpoint: 'POST /api/v1/enhance-prompt',
                        task: 'Art-Directed Prompt Expansion',
                        op: 'enhance-prompt' as const,
                      },
                    ] as const
                  ).map((row) => {
                    const localAmount = getUtilityLocalPrice(row.op, country.currency, 1)
                    return (
                      <tr key={row.endpoint}>
                        <td className="px-5 py-3 font-mono text-xs text-primary whitespace-nowrap">
                          {row.endpoint}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{row.task}</td>
                        <td className="px-5 py-3 text-right font-mono text-muted-foreground tabular-nums">
                          {formatLocalAmount(UTILITY_PRICES_NGN[row.op], 'NGN')}
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-semibold text-foreground tabular-nums">
                          {formatLocalAmount(localAmount, country.currency)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </motion.section>

          {/* FAQ */}
          <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            custom={3}
            variants={fadeUp}
            className="mx-auto mt-20 max-w-3xl"
          >
            <h2 className="text-center text-2xl font-bold tracking-tight text-foreground">
              Frequently Asked <span className="text-primary">Questions</span>
            </h2>
            <div className="mt-8 flex flex-col gap-4">
              {faqs.map((item) => (
                <div key={item.q} className="rounded-2xl border border-border bg-card px-6 py-5">
                  <h3 className="text-sm font-semibold text-foreground">{item.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </div>
              ))}
            </div>
          </motion.section>
        </div>
      </main>
      <div className="px-6 pb-16">
        <OpenSourceBanner description="Transparent pricing and open-source code. Audit how every Pictura model is routed and billed directly on GitHub." />
      </div>
      <Footer />
    </>
  )
}
