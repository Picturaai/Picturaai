'use client'

import React from 'react'

const BAR_HEIGHTS = [
  14, 24, 38, 28, 46, 54, 34, 22, 48, 60, 42, 30, 52, 36, 20, 44, 58, 38, 26, 50,
  32, 18, 40, 54, 36, 24, 46, 30, 20, 34, 48, 26, 16, 28, 40, 22,
]

export function DottedWaveform({
  active = false,
  bars = 28,
  className = '',
}: {
  active?: boolean
  bars?: number
  className?: string
}) {
  const slice = BAR_HEIGHTS.slice(0, bars)
  return (
    <div
      className={`flex items-center gap-[3px] h-10 ${className}`}
      aria-hidden="true"
    >
      {slice.map((h, i) => {
        const dotCount = Math.max(2, Math.round(h / 12))
        const isAccent = active && i % 3 !== 2
        return (
          <div key={i} className="flex flex-col items-center justify-center gap-[2px]">
            {Array.from({ length: dotCount }).map((_, dotIdx) => (
              <span
                key={dotIdx}
                className={`block h-[3px] w-[3px] rounded-full transition-colors duration-200 ${
                  isAccent
                    ? 'bg-primary'
                    : active
                      ? 'bg-foreground/75'
                      : 'bg-foreground/20'
                }`}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}

export function TtsArchitectureSvg() {
  const heights = [18, 30, 44, 24, 56, 70, 46, 32, 62, 76, 52, 38, 66, 48, 28, 54, 68, 42, 26, 48, 34, 22]
  return (
    <svg
      viewBox="0 0 360 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-32"
      aria-hidden="true"
    >
      <line x1="16" y1="64" x2="344" y2="64" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 4" />
      {heights.map((h, i) => {
        const x = 28 + i * 14.5
        const y = 64 - h / 2
        const highlight = i >= 6 && i <= 14
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="5"
            height={h}
            rx="2.5"
            fill={highlight ? '#C87941' : 'currentColor'}
            fillOpacity={highlight ? 0.9 : 0.18}
          />
        )
      })}
      <rect x="22" y="12" width="110" height="22" rx="11" fill="currentColor" fillOpacity="0.06" />
      <text x="34" y="27" fill="currentColor" fillOpacity="0.7" fontSize="10" fontFamily="monospace">
        TTFB &lt; 150ms
      </text>
      <text x="272" y="27" fill="#C87941" fontSize="10" fontFamily="monospace">
        S3 Pro
      </text>
    </svg>
  )
}

export function SttArchitectureSvg() {
  return (
    <svg
      viewBox="0 0 360 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-32"
      aria-hidden="true"
    >
      <rect x="16" y="18" width="104" height="26" rx="8" stroke="currentColor" strokeOpacity="0.16" />
      <text x="28" y="35" fill="currentColor" fillOpacity="0.8" fontSize="10" fontFamily="monospace">
        Speaker 01
      </text>

      <rect x="132" y="18" width="96" height="26" rx="8" stroke="#C87941" strokeOpacity="0.55" />
      <text x="144" y="35" fill="#C87941" fontSize="10" fontFamily="monospace">
        (excited)
      </text>

      <rect x="240" y="18" width="104" height="26" rx="8" stroke="currentColor" strokeOpacity="0.16" />
      <text x="252" y="35" fill="currentColor" fillOpacity="0.8" fontSize="10" fontFamily="monospace">
        Speaker 02
      </text>

      <path
        d="M16 84 C 46 60, 74 108, 108 82 C 140 58, 174 110, 208 80 C 242 54, 276 106, 312 78 L 344 82"
        stroke="#C87941"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line x1="16" y1="108" x2="344" y2="108" stroke="currentColor" strokeOpacity="0.12" />
      <text x="16" y="122" fill="currentColor" fillOpacity="0.5" fontSize="9.5" fontFamily="monospace">
        00:00
      </text>
      <text x="166" y="122" fill="currentColor" fillOpacity="0.5" fontSize="9.5" fontFamily="monospace">
        00:18
      </text>
      <text x="314" y="122" fill="currentColor" fillOpacity="0.5" fontSize="9.5" fontFamily="monospace">
        00:36
      </text>
    </svg>
  )
}

export function VoiceCloneArchitectureSvg() {
  return (
    <svg
      viewBox="0 0 360 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-32"
      aria-hidden="true"
    >
      <circle cx="88" cy="64" r="40" stroke="currentColor" strokeOpacity="0.14" />
      <circle cx="88" cy="64" r="28" stroke="currentColor" strokeOpacity="0.22" strokeDasharray="3 3" />
      <circle cx="88" cy="64" r="14" fill="#C87941" fillOpacity="0.18" stroke="#C87941" />
      <text x="74" y="68" fill="#C87941" fontSize="10" fontWeight="600" fontFamily="monospace">
        15s
      </text>

      <line x1="138" y1="64" x2="216" y2="64" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="4 4" />
      <path d="M210 58 L218 64 L210 70" stroke="#C87941" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />

      <rect x="228" y="28" width="112" height="72" rx="12" stroke="currentColor" strokeOpacity="0.18" />
      <line x1="246" y1="50" x2="320" y2="50" stroke="#C87941" strokeWidth="3" strokeLinecap="round" />
      <line x1="246" y1="64" x2="306" y2="64" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <line x1="246" y1="78" x2="292" y2="78" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" strokeLinecap="round" />
      <text x="246" y="116" fill="currentColor" fillOpacity="0.55" fontSize="9.5" fontFamily="monospace">
        Private reference_id
      </text>
    </svg>
  )
}
