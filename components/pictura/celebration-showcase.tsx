'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { createDesignFromTemplate } from '@/lib/celebration-templates'
import { CelebrationCanvas } from './celebration-canvas'

const FEATURED_SHOWCASE = [
  {
    id: 'christmas-botanical-arch',
    tag: 'Holiday Flyer',
    title: 'Noel Botanical Arch',
    description: 'Editable Christmas flyer with warm arch framing',
  },
  {
    id: 'new-year-gala-2027',
    tag: 'New Year Poster',
    title: 'Cheers to 2027',
    description: 'Editorial New Year poster with flat compass rays',
  },
  {
    id: 'eid-mubarak-crescent',
    tag: 'Eid Greeting',
    title: 'Eid Mubarak Arch',
    description: 'Lantern & crescent card for family & loved ones',
  },
  {
    id: 'logo-heirloom-monogram',
    tag: 'Custom Logo',
    title: 'Heirloom Monogram Crest',
    description: 'Editable SVG & PNG emblem for events and brands',
  },
] as const

export function CelebrationShowcase() {
  return (
    <section className="py-16 sm:py-24 border-t border-border/50 bg-background">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              Seasonal Celebration &amp; Logo Studio
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
              Design flyers, cards &amp; logos for the people you love
            </h2>
            <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
              18 editable celebration styles for Christmas, New Year, Eid, Birthdays, Weddings, Detty December, and custom monogram logos. Type to personalize and export crisp PNG or SVG in seconds.
            </p>
          </div>

          <Link
            href="/celebrate"
            prefetch={false}
            className="inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-medium text-background hover:bg-foreground/90 transition-colors shrink-0"
          >
            Open Celebration Studio
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURED_SHOWCASE.map((item) => {
            const design = createDesignFromTemplate(item.id)
            return (
              <Link
                key={item.id}
                href={`/celebrate?template=${item.id}`}
                prefetch={false}
                className="group flex flex-col rounded-2xl border border-border bg-card p-3.5 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center justify-center rounded-xl bg-secondary/45 p-3 h-64 overflow-hidden">
                  <CelebrationCanvas
                    design={design}
                    className="h-full w-auto max-w-full border-0 rounded-lg"
                    alt={item.title}
                  />
                </div>
                <div className="mt-3.5 px-0.5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      {item.tag}
                    </span>
                    <h3 className="mt-1 text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-foreground">
                    Edit template
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      strokeWidth={1.75}
                    />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
