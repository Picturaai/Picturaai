'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Gift, Heart, LayoutGrid, Pencil, Download, Stamp } from 'lucide-react'
import {
  SEASONAL_TEMPLATES,
  buildDesignStateFromTemplate,
  type SeasonalTemplate,
} from '@/lib/seasonal-templates'
import { SeasonalArtworkSvg } from './seasonal-artwork-svg'

type ShowcaseTab = 'flyers' | 'loved-ones' | 'logos'

const SHOWCASE_TABS: { id: ShowcaseTab; label: string; templateIds: string[] }[] = [
  {
    id: 'flyers',
    label: 'Holiday Flyers',
    templateIds: [
      'merry-evergreen-wreath',
      'new-year-2027-gala',
      'swiss-countdown-poster',
      'christmas-eve-candlelight',
    ],
  },
  {
    id: 'loved-ones',
    label: 'For Loved Ones',
    templateIds: [
      'love-holiday-keepsake',
      'family-gratitude-postcard',
      'nordic-winter-wishes',
      'best-friend-holiday-cheers',
    ],
  },
  {
    id: 'logos',
    label: 'Logos & Crests',
    templateIds: [
      'family-holiday-crest-logo',
      'hearth-pine-brand-logo',
      'north-star-studio-logo',
      'couple-monogram-seal',
    ],
  },
]

export function SeasonalShowcaseSection() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('flyers')

  const displayedTemplates = useMemo(() => {
    const config = SHOWCASE_TABS.find((t) => t.id === activeTab) ?? SHOWCASE_TABS[0]
    return config.templateIds
      .map((id) => SEASONAL_TEMPLATES.find((t) => t.id === id))
      .filter((t): t is SeasonalTemplate => Boolean(t))
  }, [activeTab])

  return (
    <section className="border-t border-border bg-background py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
              <Gift className="h-3.5 w-3.5" />
              Seasonal Celebration Studio · Flyers, Cards &amp; Logos
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
              Create festive flyers, loved-one cards &amp; custom logos in seconds
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Choose from 19 flat-crafted holiday flyers, heartfelt keepsake cards, New Year invitations, and family or brand logos. Click any text to edit live and download crisp PNG or SVG.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Seasonal design collections"
            className="grid grid-cols-3 rounded-lg border border-border bg-secondary/50 p-1 sm:inline-flex"
          >
            {SHOWCASE_TABS.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-2 text-center text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'bg-card text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Live Vector Preview Grid */}
        <div
          role="tabpanel"
          aria-label={SHOWCASE_TABS.find((t) => t.id === activeTab)?.label}
          className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {displayedTemplates.map((tpl) => {
            const previewDesign = buildDesignStateFromTemplate(tpl)
            const previewFormat = tpl.kind === 'logo' ? 'square' : 'flyer'
            return (
              <Link
                key={tpl.id}
                href={`/celebrate?template=${tpl.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary"
              >
                <div className="bg-secondary/45 p-3">
                  <div
                    className={`mx-auto w-full overflow-hidden rounded-lg border border-border ${
                      tpl.kind === 'logo' ? 'aspect-square' : 'aspect-[4/5]'
                    }`}
                  >
                    <SeasonalArtworkSvg
                      design={{ ...previewDesign, format: previewFormat }}
                      template={tpl}
                      className="h-full w-full block"
                    />
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                      {tpl.kind === 'logo' ? 'Logo & Crest' : tpl.category.replace('-', ' ')}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                      {tpl.name}
                    </h3>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                    Customize now
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>

        {/* Clean 4-item feature strip + primary CTA */}
        <div className="mt-10 grid grid-cols-1 overflow-hidden rounded-xl border border-border bg-card divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {[
            {
              Icon: Pencil,
              title: 'Type & edit live',
              desc: 'Click directly on headlines, names, dates, or messages to personalize instantaneously.',
            },
            {
              Icon: Heart,
              title: 'Made for loved ones',
              desc: 'One-click heartfelt message ideas plus optional photo upload for keepsake cards.',
            },
            {
              Icon: Stamp,
              title: 'Logos & family crests',
              desc: 'Create custom monograms, festive seals, and clean geometric brand logos.',
            },
            {
              Icon: Download,
              title: 'Crisp PNG & SVG',
              desc: 'Export print-ready high-resolution PNG or infinitely scalable vector SVG free.',
            },
          ].map((item, idx) => (
            <div
              key={item.title}
              className={`p-5 ${idx >= 2 ? 'sm:border-t sm:border-border lg:border-t-0' : ''} ${
                idx % 2 === 1 ? 'sm:border-l sm:border-border lg:border-l-0' : ''
              }`}
            >
              <item.Icon className="h-4 w-4 text-primary" />
              <p className="mt-3 text-sm font-semibold text-foreground">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/celebrate"
            className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:w-auto"
          >
            <LayoutGrid className="h-4 w-4" />
            Open Celebration Studio
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/celebrate?template=family-holiday-crest-logo"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary sm:w-auto"
          >
            Design a Logo or Crest
          </Link>
        </div>
      </div>
    </section>
  )
}
