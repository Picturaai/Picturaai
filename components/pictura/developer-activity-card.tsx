'use client'

import { useState } from 'react'
import { AlertTriangle, ChevronRight, CreditCard, Info } from 'lucide-react'
import {
  computeRequestPointBreakdown,
  type TimeframeKey,
  type TimeframeMetrics,
} from '@/lib/platform-utils'

interface DeveloperActivityCardProps {
  timeframe: TimeframeKey
  metrics: TimeframeMetrics
  creditsBalance: number
  formattedBalance: string
  onOpenUsage: () => void
  onAddCredits: () => void
}

export function DeveloperActivityCard({
  timeframe,
  metrics,
  creditsBalance,
  formattedBalance,
  onOpenUsage,
  onAddCredits,
}: DeveloperActivityCardProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [showCacheInfo, setShowCacheInfo] = useState(false)

  const series = metrics.series
  const labels = metrics.labels
  const width = 520
  const height = 74
  const padX = 12
  const padY = 14
  const maxVal = Math.max(...series, 1)
  const isFlat = series.every((v) => v === 0)

  const coords = series.map((val, idx) => {
    const x =
      series.length <= 1
        ? width - padX
        : padX + (idx / (series.length - 1)) * (width - padX * 2)
    const y = isFlat
      ? height - padY
      : height - padY - (val / maxVal) * (height - padY * 2)
    return { x, y, val, label: labels[idx] ?? `P${idx + 1}` }
  })

  const activeIdx =
    selectedIndex !== null && selectedIndex < coords.length
      ? selectedIndex
      : null

  const activePoint = activeIdx !== null ? coords[activeIdx] : null
  const activeBreakdown = activePoint
    ? computeRequestPointBreakdown(activePoint.val)
    : null

  const pathD = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')

  const last = coords[coords.length - 1] ?? {
    x: width - padX,
    y: height - padY,
    val: 0,
    label: 'Now',
  }

  const completionsTotal = metrics.requests
  const cacheHitRate = metrics.requests > 0 ? '68.4%' : '—'

  // Build 8 crisp segmented bars matching the reference horizontal segments
  const segmentCount = 8
  const segmentBars = Array.from({ length: segmentCount }, (_, idx) => {
    const sourceVal = series[idx % Math.max(series.length, 1)] ?? 0
    const ratio = isFlat ? 0 : Math.max(0.14, sourceVal / maxVal)
    return { idx, val: sourceVal, ratio }
  })

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
      {/* Row 1: Total requests + Interactive SVG Chart with Floating Breakdown Popover */}
      <div className="relative p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={onOpenUsage}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>Total requests ({timeframe})</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <p className="mt-1 text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground tabular-nums">
              {metrics.requests.toLocaleString()}
            </p>
          </div>
          <span className="text-[11px] text-muted-foreground">
            Tap a point to inspect
          </span>
        </div>

        {/* Floating Breakdown Popover (Flat warm card, zero drop shadows) */}
        {activePoint && activeBreakdown && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 rounded-xl border border-border bg-background px-4 py-3 sm:max-w-[260px]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {activePoint.label} · {timeframe}
              </p>
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                Close
              </button>
            </div>
            <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {activeBreakdown.total.toLocaleString()} requests
            </p>
            <div className="mt-2.5 border-t border-border pt-2.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-foreground/85">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-primary flex-shrink-0" />
                  <span>Text-to-Image</span>
                </span>
                <span className="font-mono font-medium text-foreground tabular-nums">
                  {activeBreakdown.imageCount.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-foreground/85">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-foreground flex-shrink-0" />
                  <span>Edits &amp; Audio</span>
                </span>
                <span className="font-mono font-medium text-foreground tabular-nums">
                  {activeBreakdown.editAudioCount.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[72px] overflow-visible select-none"
            role="img"
            aria-label="Interactive API requests chart"
          >
            {/* Baseline */}
            <line
              x1={padX}
              y1={height - padY}
              x2={width - padX}
              y2={height - padY}
              stroke="var(--border)"
              strokeWidth="1"
            />
            {/* Selected vertical cursor guide */}
            {activePoint && (
              <line
                x1={activePoint.x}
                y1={6}
                x2={activePoint.x}
                y2={height - padY}
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}
            {/* Trend path */}
            <path
              d={pathD}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Interactive data points */}
            {coords.map((pt, idx) => {
              const isSelected = activeIdx === idx
              const isLast = idx === coords.length - 1
              return (
                <g
                  key={pt.label + idx}
                  className="cursor-pointer"
                  onClick={() => setSelectedIndex(isSelected ? null : idx)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                >
                  <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? '5' : isLast ? '4' : '3'}
                    fill={isSelected ? 'var(--primary)' : 'var(--card)'}
                    stroke="var(--primary)"
                    strokeWidth="2"
                  />
                </g>
              )
            })}
          </svg>
          <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-muted-foreground tabular-nums">
            <span>{labels[0]}</span>
            <span>{labels[Math.floor(labels.length / 2)]}</span>
            <span>{last.label}</span>
          </div>
        </div>
      </div>

      {/* Row 2: Image & Audio Completions + 8-segment horizontal strip */}
      <button
        type="button"
        onClick={onOpenUsage}
        className="w-full p-5 text-left transition-colors hover:bg-secondary/25"
      >
        <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
          <span>Image &amp; Audio Completions</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </div>
        <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
          {completionsTotal.toLocaleString()}
        </p>
        <div className="mt-5 grid grid-cols-8 gap-2 items-end h-7" aria-hidden="true">
          {segmentBars.map((bar) => (
            <div key={bar.idx} className="flex h-full items-end">
              <div
                className={`w-full rounded-[2px] transition-all ${
                  isFlat ? 'h-[2px] bg-border' : 'bg-primary/75'
                }`}
                style={
                  isFlat
                    ? undefined
                    : { height: `${Math.round(bar.ratio * 100)}%` }
                }
              />
            </div>
          ))}
        </div>
      </button>

      {/* Row 3: Prompt caching: Hit rate with info toggle */}
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenUsage}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>Prompt caching: Hit rate</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowCacheInfo((prev) => !prev)}
            aria-label="About prompt caching hit rate"
            aria-expanded={showCacheInfo}
            className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
          {cacheHitRate}
        </p>
        {showCacheInfo && (
          <p className="mt-2.5 rounded-xl border border-border bg-secondary/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            Repeated style prefixes and system templates are cached automatically on Pictura REST endpoints to reduce latency and credit spend.
          </p>
        )}
        <div className="mt-4 h-[1px] w-full bg-border" />
      </div>

      {/* Row 4: Credit remaining (warm cream highlight matching reference) */}
      <div className="bg-[#F6EFE4] dark:bg-primary/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Credit remaining
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground tabular-nums">
              {formattedBalance}
            </span>
            {creditsBalance <= 0 && (
              <AlertTriangle
                className="h-4 w-4 text-primary"
                aria-label="Low credit balance"
              />
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onAddCredits}
          className="inline-flex h-9 w-fit items-center justify-center gap-1.5 self-start sm:self-auto rounded-lg bg-foreground px-4 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
        >
          <CreditCard className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Add credits</span>
        </button>
      </div>
    </div>
  )
}
