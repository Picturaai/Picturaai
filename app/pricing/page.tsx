'use client'

import { useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import Link from 'next/link'
import { Navbar } from '@/components/pictura/navbar'
import { Footer } from '@/components/pictura/footer'
import { OpenSourceBanner } from '@/components/pictura/open-source-banner'
import { useGeoPricing } from '@/hooks/use-geo-pricing'
import { formatLocalAmount, getUtilityLocalPrice, type UtilityOperation } from '@/lib/pricing'
import {
  ApertureIcon,
  ApiKeyIcon,
  ArrowRightIcon,
  BrushSparkIcon,
  CheckIcon,
  EndpointsIcon,
  FilmPlayIcon,
  ImageSparkIcon,
  PlusIcon,
  SparkIcon,
  StudioWindowIcon,
  TypeFrameIcon,
  VoiceWaveIcon,
  type PricingIcon,
} from '@/components/pictura/pricing-icons'

/** Prices can be shown per single generation or per batch of this many. */
const VOLUME = 1000

const EASE = [0.22, 1, 0.36, 1] as const

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.07, ease: EASE },
  }),
}

const STUDIO_FEATURES = [
  'Text-to-Image and Image-to-Image in the browser',
  'Full-resolution PNG and JPG downloads',
  'No credit card required to start',
  'Safe, moderated generation pipeline',
  'Early access to pi-1.0 and pi-1.5 Turbo',
]

type ModelTier = {
  id: string
  name: string
  category: string
  unit: string
  volumeUnit: string
  resolution: string
  latency: string
  flagship?: boolean
  icon: PricingIcon
  note: string
}

const MODEL_TIERS: readonly ModelTier[] = [
  {
    id: 'pi-1.0',
    name: 'Pictura pi-1.0',
    category: 'Image · Foundational',
    unit: 'per image',
    volumeUnit: 'per 1,000 images',
    resolution: 'Up to 1024 × 1024',
    latency: '4–6s',
    icon: ImageSparkIcon,
    note: 'Balanced compositions and reliable prompt adherence for high-volume work.',
  },
  {
    id: 'pi-1.5-turbo',
    name: 'Pictura pi-1.5 Turbo',
    category: 'Image · Flagship',
    unit: 'per image',
    volumeUnit: 'per 1,000 images',
    resolution: 'Up to 2048 × 2048',
    latency: '2–5s',
    flagship: true,
    icon: ApertureIcon,
    note: 'Photoreal studio imagery and product shots with 2x faster inference.',
  },
  {
    id: 'picturasound-v1',
    name: 'Pictura Audio & Voice',
    category: 'Audio · Speech & Music',
    unit: 'per audio',
    volumeUnit: 'per 1,000 clips',
    resolution: '44.1 kHz stereo',
    latency: '3–10s',
    icon: VoiceWaveIcon,
    note: 'Expressive speech, voice cloning, Afrobeats, Amapiano and instrumentals.',
  },
  {
    id: 'pi-2.0-pro',
    name: 'Pictura pi-2.0 Pro',
    category: 'Image · Precision',
    unit: 'per image',
    volumeUnit: 'per 1,000 images',
    resolution: 'Up to 2048 × 2048',
    latency: '4–7s',
    icon: TypeFrameIcon,
    note: 'Crisp in-image typography, packaging, architecture and editorial posters.',
  },
  {
    id: 'pi-atelier',
    name: 'Pictura Atelier',
    category: 'Image · Editorial art',
    unit: 'per image',
    volumeUnit: 'per 1,000 images',
    resolution: 'Up to 2048 × 2048',
    latency: '4–8s',
    icon: BrushSparkIcon,
    note: 'Expressive illustration, gouache and painterly concept art.',
  },
  {
    id: 'picturagen-v2.5',
    name: 'PicturaGen v2.5',
    category: 'Video · HD 24fps',
    unit: 'per clip',
    volumeUnit: 'per 1,000 clips',
    resolution: '1280 × 720 HD',
    latency: '12–25s',
    icon: FilmPlayIcon,
    note: 'Cinematic realistic and animated clips from natural-language prompts.',
  },
]

const UTILITIES: readonly { endpoint: string; task: string; op: UtilityOperation }[] = [
  { endpoint: 'POST /api/v1/upscale', task: '2x–4x super-resolution upscaling', op: 'upscale' },
  { endpoint: 'POST /api/v1/remove-background', task: 'Transparent PNG subject isolation', op: 'remove-background' },
  { endpoint: 'POST /api/v1/enhance-prompt', task: 'Art-directed prompt expansion', op: 'enhance-prompt' },
]

/** A price that rolls vertically when its value changes (the per-1,000 toggle). */
function RollingValue({ value, className }: { value: string; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <span className="relative inline-flex overflow-hidden py-[0.06em] align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          data-price
          initial={reduce ? false : { y: '70%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: '-70%', opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.38, ease: EASE }}
          className={className}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function UnitSwitch({ on, onChange }: { on: boolean; onChange: (next: boolean) => void }) {
  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Show prices per 1,000 generations"
        onClick={() => onChange(!on)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
          on ? 'border-primary bg-primary' : 'border-border bg-secondary'
        }`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 520, damping: 34 }}
          className={`block h-5 w-5 rounded-full border ${
            on ? 'ml-[23px] border-primary-foreground bg-primary-foreground' : 'ml-[3px] border-border bg-card'
          }`}
        />
      </button>
      <span className="text-[15px] font-medium text-foreground">Price per 1,000</span>
      <span className="rounded-full bg-primary/10 px-3 py-1 text-[13px] font-medium text-primary">
        No volume tiers
      </span>
    </div>
  )
}

function FeatureList({ items, strong }: { items: readonly string[]; strong?: boolean }) {
  return (
    <ul className="flex flex-col gap-3.5">
      {items.map((label) => (
        <li key={label} className="flex items-start gap-3 text-[15px] leading-6 text-foreground">
          <span
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
              strong ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary'
            }`}
          >
            <CheckIcon className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          <span>{label}</span>
        </li>
      ))}
    </ul>
  )
}

type PlanCardProps = {
  recommended?: boolean
  bandLabel: string
  bandAside: string
  icon: PricingIcon
  name: string
  forWho: string
  priceLabel: string
  price: ReactNode
  period: string
  cta: { href: string; label: string }
  footnote: ReactNode
  featuresTitle: string
  features: readonly string[]
}

function PlanCard(props: PlanCardProps) {
  const { recommended, icon: Icon } = props
  return (
    <article
      data-plan={props.name}
      data-recommended={recommended ? 'true' : undefined}
      className={`group flex h-full flex-col rounded-[28px] border bg-card p-2 transition-[transform,border-color] duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
        recommended ? 'border-primary' : 'border-border hover:border-primary/45'
      }`}
    >
      <div
        className={`flex h-11 items-center justify-between rounded-[20px] px-4 text-[13px] font-medium ${
          recommended ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground'
        }`}
      >
        <span className="inline-flex items-center gap-2">
          {recommended && <SparkIcon className="h-3.5 w-3.5" />}
          {props.bandLabel}
        </span>
        <span className={recommended ? 'text-primary-foreground/80' : 'text-muted-foreground'}>{props.bandAside}</span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-6 pt-7 sm:px-7 sm:pb-8">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${
              recommended ? 'border-primary/25 bg-primary/10 text-primary' : 'border-border bg-background text-primary'
            }`}
          >
            <Icon className="h-5 w-5" />
          </span>
          <h3 className="text-[22px] font-semibold tracking-tight text-foreground">{props.name}</h3>
        </div>
        <p className="mt-3 min-h-12 text-[15px] leading-6 text-muted-foreground">{props.forWho}</p>

        <p className="mt-6 text-[13px] font-medium text-muted-foreground">{props.priceLabel}</p>
        <div className="mt-1 flex min-h-[64px] flex-wrap items-end gap-x-2.5">
          {props.price}
          <span className="pb-2 text-[15px] text-muted-foreground">{props.period}</span>
        </div>

        <Link
          href={props.cta.href}
          prefetch={false}
          className={`group/cta mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card ${
            recommended
              ? 'bg-primary text-primary-foreground hover:bg-primary/90'
              : 'border border-foreground/15 bg-background text-foreground hover:border-foreground/35'
          }`}
        >
          {props.cta.label}
          <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-0.5" />
        </Link>
        <div className="mt-3 text-center text-[13px] text-muted-foreground">{props.footnote}</div>

        <div className="my-7 h-px bg-border" />
        <p className="mb-4 text-[13px] font-medium text-muted-foreground">{props.featuresTitle}</p>
        <FeatureList items={props.features} strong={recommended} />
      </div>
    </article>
  )
}

function ModelCard({ tier, price, unit }: { tier: ModelTier; price: string; unit: string }) {
  const Icon = tier.icon
  return (
    <article
      data-model={tier.id}
      className={`flex h-full w-[84%] shrink-0 snap-start flex-col rounded-[24px] border bg-card p-6 transition-[transform,border-color] duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto ${
        tier.flagship ? 'border-primary' : 'border-border hover:border-primary/45'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
            tier.flagship ? 'bg-primary text-primary-foreground' : 'bg-secondary text-primary'
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
        {tier.flagship ? (
          <span className="rounded-full bg-primary/10 px-3 py-1 text-[13px] font-medium text-primary">Flagship</span>
        ) : (
          <span className="pt-1 text-[13px] text-muted-foreground">{tier.category.split(' · ')[0]}</span>
        )}
      </div>

      <h3 className="mt-5 text-[17px] font-semibold tracking-tight text-foreground">{tier.name}</h3>
      <p className="mt-0.5 font-mono text-[13px] text-muted-foreground">{tier.id}</p>

      <div className="mt-5 flex flex-wrap items-end gap-x-2">
        <RollingValue
          value={price}
          className="text-[36px] font-semibold leading-none tracking-tight text-foreground tabular-nums"
        />
        <span className="pb-1 text-[13px] text-muted-foreground">{unit}</span>
      </div>

      <p className="mt-4 flex-1 text-[15px] leading-6 text-muted-foreground">{tier.note}</p>

      <div className="mt-6 flex flex-wrap gap-2">
        <span className="rounded-full border border-border bg-background px-3 py-1 text-[13px] text-foreground/80">
          {tier.resolution}
        </span>
        <span className="rounded-full border border-border bg-background px-3 py-1 font-mono text-[13px] text-foreground/80">
          {tier.latency}
        </span>
      </div>
    </article>
  )
}

function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: ReactNode; body?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-[13px] font-medium text-primary">{eyebrow}</p>
      <h2 className="mt-2 text-[28px] font-semibold leading-[1.15] tracking-tight text-foreground text-balance sm:text-[36px]">
        {title}
      </h2>
      {body && <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{body}</p>}
    </div>
  )
}

export default function PricingPage() {
  const { country, formatModelPrice, getModelPrice } = useGeoPricing()
  const [perThousand, setPerThousand] = useState(false)
  const [activeModel, setActiveModel] = useState(0)
  const railRef = useRef<HTMLDivElement>(null)

  const count = perThousand ? VOLUME : 1
  const money = (amount: number) => formatLocalAmount(amount, country.currency)
  const modelPrice = (id: string) => (perThousand ? money(getModelPrice(id, VOLUME)) : formatModelPrice(id))

  const pi10 = formatModelPrice('pi-1.0')
  const pi15 = formatModelPrice('pi-1.5-turbo')
  const audio = formatModelPrice('picturasound-v1')

  const onRailScroll = () => {
    const rail = railRef.current
    if (!rail) return
    const card = rail.firstElementChild as HTMLElement | null
    if (!card) return
    const step = card.offsetWidth + 16
    setActiveModel(Math.min(MODEL_TIERS.length - 1, Math.max(0, Math.round(rail.scrollLeft / step))))
  }

  const faqs = [
    {
      q: 'How does pay-as-you-go billing work?',
      a: `You only pay for successful API requests, with no monthly subscription or seat fees. Pictura pi-1.0 is ${pi10} per image, pi-1.5 Turbo is ${pi15} per image, and Audio & Voice is ${audio} per generation.`,
    },
    {
      q: 'Why are the models priced differently?',
      a: `pi-1.0 is our streamlined foundational model at ${pi10} per image. pi-1.5 Turbo adds 2048 × 2048 photorealism and 2x faster inference at ${pi15}. Audio & Voice synthesis is ${audio} per generation.`,
    },
    {
      q: 'Is Pictura Studio still free?',
      a: `Yes. Pictura Studio stays free (${country.symbol}0) for creators during the beta. Pay-as-you-go rates only apply to API workloads.`,
    },
    {
      q: 'Which currency am I charged in?',
      a: 'The currency on this page is the one your API usage is billed in, converted at the same rate across the website, signup and the API.',
    },
  ]

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pb-24 pt-28">
        <div className="mx-auto max-w-[67rem] px-5 sm:px-6">
          {/* Header */}
          <motion.header
            initial="hidden"
            animate="visible"
            custom={0}
            variants={fadeUp}
            className="mx-auto max-w-3xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-[13px] font-medium text-foreground">
              <SparkIcon className="h-3 w-3 text-primary" />
              Pricing
            </span>
            <h1 className="mt-5 text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] text-foreground text-balance sm:text-[56px]">
              Free to create. <span className="text-primary">Fair to scale.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[17px] leading-7 text-muted-foreground text-balance">
              Make images and voices free in Pictura Studio, then build with the API from{' '}
              <span className="font-semibold text-foreground">{pi10}</span> per image. No subscriptions, no minimums.
            </p>
            <div className="mt-7 flex justify-center">
              <UnitSwitch on={perThousand} onChange={setPerThousand} />
            </div>
          </motion.header>

          {/* Plans */}
          <motion.section
            aria-label="Plans"
            initial="hidden"
            animate="visible"
            custom={1}
            variants={fadeUp}
            className="mt-10 grid items-stretch gap-5 md:grid-cols-2"
          >
            <PlanCard
              bandLabel="For creators"
              bandAside="Beta"
              icon={StudioWindowIcon}
              name="Pictura Studio"
              forWho="For creators making images and voices in the browser."
              priceLabel="Always"
              price={
                <span className="text-[56px] font-semibold leading-none tracking-[-0.03em] text-foreground tabular-nums">
                  {country.symbol}0
                </span>
              }
              period="forever, in Studio"
              cta={{ href: '/studio', label: 'Open Pictura Studio' }}
              footnote="No card required"
              featuresTitle="What's included"
              features={STUDIO_FEATURES}
            />
            <PlanCard
              recommended
              bandLabel="Recommended"
              bandAside="For developers"
              icon={ApiKeyIcon}
              name="Developer API"
              forWho="For teams building image, video and voice into their products."
              priceLabel="Starting at"
              price={
                <RollingValue
                  value={modelPrice('pi-1.0')}
                  className="text-[56px] font-semibold leading-none tracking-[-0.03em] text-foreground tabular-nums"
                />
              }
              period={perThousand ? 'per 1,000 images' : 'per image'}
              cta={{ href: '/developers/signup', label: 'Get your API key' }}
              footnote={
                <Link
                  href="/docs"
                  prefetch={false}
                  className="font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-primary"
                >
                  Read the API docs
                </Link>
              }
              featuresTitle="Pay only for successful calls"
              features={[
                `pi-1.0 at ${pi10} per image`,
                `pi-1.5 Turbo at ${pi15} per image`,
                `Audio & Voice at ${audio} per generation`,
                'One Bearer key with automatic provider failover',
                'No monthly minimums or seat fees',
              ]}
            />
          </motion.section>

          {/* Per-model rates */}
          <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            custom={0}
            variants={fadeUp}
            className="mt-24 sm:mt-28"
          >
            <SectionHeading
              eyebrow="API rates"
              title={
                <>
                  Every model, <span className="text-primary">one clear rate</span>
                </>
              }
              body="Every successful call is billed at its model's rate. No tiers, no minimums, no seat fees."
            />

            <div
              ref={railRef}
              onScroll={onRailScroll}
              className="-mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden"
            >
              {MODEL_TIERS.map((tier) => (
                <ModelCard
                  key={tier.id}
                  tier={tier}
                  price={modelPrice(tier.id)}
                  unit={perThousand ? tier.volumeUnit : tier.unit}
                />
              ))}
            </div>
            <div className="mt-5 flex justify-center gap-1.5 sm:hidden" aria-hidden="true">
              {MODEL_TIERS.map((tier, i) => (
                <span
                  key={tier.id}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === activeModel ? 'w-5 bg-primary' : 'w-1.5 bg-border'
                  }`}
                />
              ))}
            </div>

            {/* Utility endpoints */}
            <div className="mt-10 rounded-[24px] border border-border bg-card">
              <div className="flex items-center gap-3 px-6 py-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary">
                  <EndpointsIcon className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h3 className="text-[17px] font-semibold tracking-tight text-foreground">Utility endpoints</h3>
                  <p className="text-[13px] text-muted-foreground">Billed per call, like the models above.</p>
                </div>
              </div>
              <ul className="divide-y divide-border border-t border-border">
                {UTILITIES.map((row) => (
                  <li
                    key={row.endpoint}
                    data-utility={row.op}
                    className="flex items-center justify-between gap-4 px-6 py-4"
                  >
                    <div className="min-w-0 sm:flex sm:flex-1 sm:items-center sm:gap-6">
                      <p className="truncate font-mono text-[13px] text-primary sm:w-72 sm:shrink-0">{row.endpoint}</p>
                      <p className="mt-0.5 text-[15px] text-muted-foreground sm:mt-0">{row.task}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <RollingValue
                        value={money(getUtilityLocalPrice(row.op, country.currency, count))}
                        className="text-[17px] font-semibold text-foreground tabular-nums"
                      />
                      <p className="text-[13px] text-muted-foreground">{perThousand ? 'per 1,000' : 'per call'}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </motion.section>

          {/* FAQ */}
          <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            custom={0}
            variants={fadeUp}
            className="mt-24 grid gap-10 sm:mt-28 lg:grid-cols-[1fr_1.6fr] lg:gap-16"
          >
            <SectionHeading
              eyebrow="Questions"
              title={
                <>
                  Pricing, <span className="text-primary">answered</span>
                </>
              }
              body="Anything else? The API docs cover limits, retries and billing in detail."
            />
            <div className="flex flex-col gap-3">
              {faqs.map((item, i) => (
                <details
                  key={item.q}
                  open={i === 0}
                  className="group rounded-[20px] border border-border bg-card px-6 transition-colors duration-200 open:border-primary/40 hover:border-primary/40"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[15px] font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-primary transition-transform duration-300 group-open:rotate-45">
                      <PlusIcon className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                  </summary>
                  <p className="-mt-1 pb-5 pr-10 text-[15px] leading-6 text-muted-foreground">{item.a}</p>
                </details>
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
