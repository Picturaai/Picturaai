'use client'

import React from 'react'
import {
  CANVAS_FORMATS,
  FONT_STYLES,
  formatMonogram,
  getPaletteById,
  wrapCanvasLines,
  type ColorPalette,
  type DesignFields,
  type DesignState,
  type MotifId,
  type SeasonalTemplate,
} from '@/lib/seasonal-templates'

export type EditableFieldKey = keyof DesignFields

interface ArtworkProps {
  design: DesignState
  template: SeasonalTemplate
  svgRef?: React.RefObject<SVGSVGElement | null>
  interactive?: boolean
  activeField?: EditableFieldKey | null
  onSelectField?: (field: EditableFieldKey) => void
  className?: string
}

/** Crisp, 100% flat solid-color vector motifs (zero gradients, zero shadows). */
function SeasonalMotif({
  motif,
  cx,
  cy,
  size,
  palette,
}: {
  motif: MotifId
  cx: number
  cy: number
  size: number
  palette: ColorPalette
}) {
  if (motif === 'none') return null
  const scale = size / 100

  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {motif === 'wreath' && (
        <g>
          <circle cx="0" cy="0" r="36" fill="none" stroke={palette.accent} strokeWidth="2.5" />
          <circle cx="0" cy="0" r="30" fill="none" stroke={palette.border} strokeWidth="1.2" strokeDasharray="3 4" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <g key={deg} transform={`rotate(${deg}) translate(0, -36)`}>
              <ellipse cx="-5" cy="-3" rx="3.2" ry="7.5" transform="rotate(-32 -5 -3)" fill={palette.accent} />
              <ellipse cx="5" cy="-3" rx="3.2" ry="7.5" transform="rotate(32 5 -3)" fill={palette.ink} opacity="0.88" />
            </g>
          ))}
          {[15, 75, 135, 195, 255, 315].map((deg) => (
            <g key={`b-${deg}`} transform={`rotate(${deg}) translate(0, -36)`}>
              <circle cx="0" cy="0" r="3.4" fill={palette.accentAlt} />
            </g>
          ))}
          {/* Flat ribbon bow at bottom */}
          <path d="M0 34 L-16 26 L-12 40 Z" fill={palette.accentAlt} />
          <path d="M0 34 L16 26 L12 40 Z" fill={palette.accentAlt} />
          <path d="M-3 36 L-11 50 L-4 47 Z" fill={palette.accentAlt} />
          <path d="M3 36 L11 50 L4 47 Z" fill={palette.accentAlt} />
          <circle cx="0" cy="34" r="4.2" fill={palette.accent} />
        </g>
      )}

      {motif === 'pine' && (
        <g>
          <polygon points="0,-48 -18,-18 18,-18" fill={palette.accent} />
          <polygon points="0,-28 -28,6 28,6" fill={palette.accent} />
          <polygon points="0,-6 -36,30 36,30" fill={palette.accent} />
          <rect x="-6" y="30" width="12" height="16" rx="2" fill={palette.ink} opacity="0.85" />
          <polygon points="0,-57 2.5,-50 9.5,-50 4,-46 6,-39 0,-43 -6,-39 -4,-46 -9.5,-50 -2.5,-50" fill={palette.accentAlt} />
          <circle cx="-10" cy="-6" r="3" fill={palette.bg} />
          <circle cx="11" cy="2" r="3" fill={palette.accentAlt} />
          <circle cx="-14" cy="18" r="3.4" fill={palette.accentAlt} />
          <circle cx="14" cy="20" r="3" fill={palette.bg} />
          <circle cx="0" cy="14" r="2.8" fill={palette.ink} />
        </g>
      )}

      {motif === 'star' && (
        <g>
          <polygon
            points="0,-48 8,-14 42,-14 14,4 24,38 0,18 -24,38 -14,4 -42,-14 -8,-14"
            fill="none"
            stroke={palette.border}
            strokeWidth="1.5"
          />
          <polygon points="0,-46 7,-7 46,0 7,7 0,46 -7,7 -46,0 -7,-7" fill={palette.accent} />
          <polygon points="0,-24 4,-4 24,0 4,4 0,24 -4,4 -24,0 -4,-4" fill={palette.bg} />
          <circle cx="0" cy="0" r="4.5" fill={palette.accentAlt} />
          <circle cx="-26" cy="-26" r="2.5" fill={palette.accent} />
          <circle cx="26" cy="-26" r="2.5" fill={palette.accent} />
          <circle cx="-26" cy="26" r="2.5" fill={palette.accent} />
          <circle cx="26" cy="26" r="2.5" fill={palette.accent} />
        </g>
      )}

      {motif === 'snowflake' && (
        <g stroke={palette.accent} strokeLinecap="round">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <line x1="0" y1="0" x2="0" y2="-44" strokeWidth="3.2" />
              <line x1="0" y1="-22" x2="-10" y2="-30" strokeWidth="2.4" />
              <line x1="0" y1="-22" x2="10" y2="-30" strokeWidth="2.4" />
              <line x1="0" y1="-34" x2="-7" y2="-40" strokeWidth="2.2" />
              <line x1="0" y1="-34" x2="7" y2="-40" strokeWidth="2.2" />
              <circle cx="0" cy="-45" r="2.5" fill={palette.accentAlt} stroke="none" />
            </g>
          ))}
          <polygon points="0,-11 9.5,-5.5 9.5,5.5 0,11 -9.5,5.5 -9.5,-5.5" fill={palette.bg} stroke={palette.accent} strokeWidth="2.4" />
          <circle cx="0" cy="0" r="3.5" fill={palette.accentAlt} stroke="none" />
        </g>
      )}

      {motif === 'heart' && (
        <g>
          <circle cx="0" cy="0" r="42" fill="none" stroke={palette.border} strokeWidth="1.5" />
          <circle cx="0" cy="0" r="36" fill="none" stroke={palette.accent} strokeWidth="1.2" strokeDasharray="3 4" />
          <path
            d="M0 24 C-2 22 -24 6 -24 -8 C-24 -19 -15 -26 -6 -26 C-1 -26 0 -21 0 -18 C0 -21 1 -26 6 -26 C15 -26 24 -19 24 -8 C24 6 2 22 0 24 Z"
            fill={palette.accentAlt}
          />
          <path d="M-34 20 Q-20 34 0 34 Q20 34 34 20" fill="none" stroke={palette.accent} strokeWidth="2" />
          <circle cx="-34" cy="20" r="2.5" fill={palette.accent} />
          <circle cx="34" cy="20" r="2.5" fill={palette.accent} />
        </g>
      )}

      {motif === 'champagne' && (
        <g>
          {/* Left tilted flute */}
          <g transform="translate(-14, 2) rotate(-14)">
            <path d="M-9,-34 L9,-34 L7,-6 C7,2 -7,2 -7,-6 Z" fill={palette.accent} />
            <rect x="-7" y="-26" width="14" height="5" fill={palette.bg} opacity="0.25" />
            <line x1="0" y1="0" x2="0" y2="30" stroke={palette.accent} strokeWidth="3" />
            <line x1="-11" y1="30" x2="11" y2="30" stroke={palette.accent} strokeWidth="3" strokeLinecap="round" />
          </g>
          {/* Right tilted flute */}
          <g transform="translate(14, 2) rotate(14)">
            <path d="M-9,-34 L9,-34 L7,-6 C7,2 -7,2 -7,-6 Z" fill={palette.ink} />
            <path d="M-7,-24 L7,-24 L6,-8 C6,-2 -6,-2 -6,-8 Z" fill={palette.accent} />
            <line x1="0" y1="0" x2="0" y2="30" stroke={palette.ink} strokeWidth="3" />
            <line x1="-11" y1="30" x2="11" y2="30" stroke={palette.ink} strokeWidth="3" strokeLinecap="round" />
          </g>
          {/* Rising flat bubbles */}
          <circle cx="0" cy="-38" r="3.5" fill={palette.accentAlt} />
          <circle cx="-8" cy="-46" r="2.4" fill={palette.accent} />
          <circle cx="9" cy="-45" r="2.8" fill={palette.accent} />
          <circle cx="1" cy="-52" r="2" fill={palette.ink} />
        </g>
      )}

      {motif === 'dove' && (
        <g>
          <circle cx="0" cy="0" r="42" fill="none" stroke={palette.border} strokeWidth="1.5" />
          <path
            d="M-28,12 C-16,12 -6,2 -2,-10 C2,-22 14,-28 24,-22 C18,-14 18,-4 26,4 C14,8 4,14 -8,22 C-16,26 -24,20 -28,12 Z"
            fill={palette.accent}
          />
          <path
            d="M-6,-4 C-16,-16 -28,-22 -36,-18 C-28,-8 -20,0 -8,4 Z"
            fill={palette.ink}
          />
          <circle cx="15" cy="-16" r="2" fill={palette.bg} />
          {/* Olive twig */}
          <path d="M22,-16 L36,-10" stroke={palette.accentAlt} strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="32" cy="-15" rx="4" ry="2.2" transform="rotate(-25 32 -15)" fill={palette.accentAlt} />
          <ellipse cx="34" cy="-8" rx="4" ry="2.2" transform="rotate(20 34 -8)" fill={palette.accentAlt} />
        </g>
      )}

      {motif === 'gift' && (
        <g>
          <rect x="-32" y="-12" width="64" height="46" rx="4" fill={palette.surface} stroke={palette.accent} strokeWidth="3" />
          <rect x="-36" y="-24" width="72" height="14" rx="3" fill={palette.accent} />
          <rect x="-6" y="-24" width="12" height="58" fill={palette.accentAlt} />
          <path d="M0,-24 C-6,-42 -26,-42 -22,-28 C-19,-22 -6,-24 0,-24 Z" fill={palette.accentAlt} />
          <path d="M0,-24 C6,-42 26,-42 22,-28 C19,-22 6,-24 0,-24 Z" fill={palette.accentAlt} />
          <circle cx="0" cy="-24" r="4.5" fill={palette.ink} />
        </g>
      )}

      {motif === 'candle' && (
        <g>
          {/* Base tray */}
          <rect x="-38" y="32" width="76" height="6" rx="3" fill={palette.accent} />
          {/* Left candle */}
          <rect x="-28" y="-4" width="14" height="36" rx="2" fill={palette.ink} opacity="0.9" />
          <path d="M-21,-22 C-16,-14 -16,-8 -21,-6 C-26,-8 -26,-14 -21,-22 Z" fill={palette.accentAlt} />
          {/* Center tall candle */}
          <rect x="-8" y="-18" width="16" height="50" rx="2" fill={palette.accent} />
          <path d="M0,-38 C6,-28 6,-21 0,-19 C-6,-21 -6,-28 0,-38 Z" fill={palette.accentAlt} />
          {/* Right candle */}
          <rect x="14" y="2" width="14" height="30" rx="2" fill={palette.ink} opacity="0.9" />
          <path d="M21,-16 C26,-8 26,-2 21,0 C16,-2 16,-8 21,-16 Z" fill={palette.accentAlt} />
        </g>
      )}

      {motif === 'crest' && (
        <g>
          <path
            d="M0,-44 L36,-32 L36,4 C36,24 18,38 0,46 C-18,38 -36,24 -36,4 L-36,-32 Z"
            fill={palette.surface}
            stroke={palette.accent}
            strokeWidth="3"
          />
          <path
            d="M0,-36 L28,-26 L28,2 C28,18 14,29 0,36 C-14,29 -28,18 -28,2 L-28,-26 Z"
            fill="none"
            stroke={palette.border}
            strokeWidth="1.5"
          />
          <line x1="0" y1="-36" x2="0" y2="36" stroke={palette.accent} strokeWidth="1.5" opacity="0.6" />
          <line x1="-28" y1="-6" x2="28" y2="-6" stroke={palette.accent} strokeWidth="1.5" opacity="0.6" />
          <polygon points="0,-24 4,-14 14,-14 6,-8 9,2 0,-4 -9,2 -6,-8 -14,-14 -4,-14" fill={palette.accentAlt} />
        </g>
      )}

      {motif === 'crown' && (
        <g>
          <path d="M-36,18 L-42,-16 L-18,2 L0,-28 L18,2 L42,-16 L36,18 Z" fill={palette.accent} />
          <rect x="-36" y="22" width="72" height="10" rx="3" fill={palette.accentAlt} />
          <circle cx="-42" cy="-20" r="4.5" fill={palette.ink} />
          <circle cx="0" cy="-34" r="5.5" fill={palette.accentAlt} />
          <circle cx="42" cy="-20" r="4.5" fill={palette.ink} />
          <circle cx="-18" cy="11" r="3" fill={palette.bg} />
          <circle cx="0" cy="11" r="3.5" fill={palette.bg} />
          <circle cx="18" cy="11" r="3" fill={palette.bg} />
        </g>
      )}
    </g>
  )
}

export function SeasonalArtworkSvg({
  design,
  template,
  svgRef,
  interactive = false,
  activeField = null,
  onSelectField,
  className = 'w-full h-full block',
}: ArtworkProps) {
  const format = CANVAS_FORMATS[design.format]
  const palette = getPaletteById(design.paletteId)
  const fonts = FONT_STYLES[design.fontStyle]
  const { width: W, height: H } = format
  const cx = W / 2
  const isBanner = design.format === 'banner'
  const isStory = design.format === 'story'
  const isSquare = design.format === 'square'
  const minDim = Math.min(W, H)

  const handleFieldClick = (field: EditableFieldKey) => {
    if (interactive && onSelectField) {
      onSelectField(field)
    }
  }

  const fieldStyle = (field: EditableFieldKey): React.CSSProperties =>
    interactive
      ? {
          cursor: 'pointer',
          opacity: activeField && activeField !== field ? 0.92 : 1,
        }
      : {}

  const monogram = formatMonogram(design.fields.monogram, design.fields.headline)
  const clipId = `photo-clip-${template.id}-${design.format}`

  // Responsive typography scales based on aspect ratio
  const pad = Math.round(minDim * 0.055)
  const headlineSize = Math.round(
    (design.fontStyle === 'poster' ? 0.088 : 0.078) * (isBanner ? H * 1.05 : minDim)
  )
  const maxHeadlineChars = isBanner ? 22 : isStory ? 13 : 16
  const headlineLines = wrapCanvasLines(design.fields.headline, maxHeadlineChars, 2)
  const messageLines = wrapCanvasLines(
    design.fields.message,
    isBanner ? 48 : isStory ? 30 : 38,
    isBanner ? 2 : 3
  )
  const recipientLines = wrapCanvasLines(design.fields.recipient, isBanner ? 38 : 30, 2)

  // --- LOGO LAYOUT 1: HERITAGE CREST / SEAL ---
  if (template.layout === 'logo-crest') {
    const ringR = Math.round(minDim * (isBanner ? 0.34 : 0.275))
    const crestCy = isBanner ? H * 0.48 : H * 0.38
    const crestCx = isBanner ? W * 0.31 : cx
    const textX = isBanner ? W * 0.67 : cx

    return (
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${W} ${H}`}
        className={className}
        role="img"
        aria-label={`${design.fields.headline} logo design`}
      >
        <rect x="0" y="0" width={W} height={H} fill={palette.bg} />
        <rect
          x={pad}
          y={pad}
          width={W - pad * 2}
          height={H - pad * 2}
          fill="none"
          stroke={palette.border}
          strokeWidth="2"
        />
        <rect
          x={pad + 12}
          y={pad + 12}
          width={W - (pad + 12) * 2}
          height={H - (pad + 12) * 2}
          fill="none"
          stroke={palette.border}
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* Circular Crest Emblem */}
        <circle cx={crestCx} cy={crestCy} r={ringR} fill={palette.surface} stroke={palette.accent} strokeWidth="3.5" />
        <circle cx={crestCx} cy={crestCy} r={ringR - 14} fill="none" stroke={palette.border} strokeWidth="1.5" />
        <circle
          cx={crestCx}
          cy={crestCy}
          r={ringR - 24}
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.2"
          strokeDasharray="3 5"
        />

        {/* Motif nestled above monogram inside seal */}
        <SeasonalMotif
          motif={design.motif}
          cx={crestCx}
          cy={crestCy - ringR * 0.46}
          size={ringR * 0.42}
          palette={palette}
        />

        {/* Bold Monogram */}
        <g onClick={() => handleFieldClick('monogram')} style={fieldStyle('monogram')}>
          <text
            x={crestCx}
            y={crestCy + ringR * 0.24}
            textAnchor="middle"
            fill={palette.ink}
            fontFamily={fonts.displayFamily}
            fontSize={Math.round(ringR * (monogram.length > 3 ? 0.44 : 0.62))}
            fontWeight="700"
            letterSpacing="4"
          >
            {monogram}
          </text>
        </g>

        {/* Bottom kicker inside crest */}
        <g onClick={() => handleFieldClick('kicker')} style={fieldStyle('kicker')}>
          <text
            x={crestCx}
            y={crestCy + ringR * 0.58}
            textAnchor="middle"
            fill={palette.accent}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.017)}
            fontWeight="700"
            letterSpacing="3"
          >
            {design.fields.kicker.slice(0, 26)}
          </text>
        </g>

        {/* Uploaded small brand icon/photo badge if user provided one */}
        {design.photoDataUrl && (
          <g>
            <defs>
              <clipPath id={clipId}>
                <circle cx={crestCx} cy={crestCy - ringR * 0.46} r={ringR * 0.22} />
              </clipPath>
            </defs>
            <circle cx={crestCx} cy={crestCy - ringR * 0.46} r={ringR * 0.23} fill={palette.accent} />
            <image
              href={design.photoDataUrl}
              x={crestCx - ringR * 0.22}
              y={crestCy - ringR * 0.68}
              width={ringR * 0.44}
              height={ringR * 0.44}
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
          </g>
        )}

        {/* Wordmark & Tagline */}
        <g onClick={() => handleFieldClick('headline')} style={fieldStyle('headline')}>
          {headlineLines.map((line, idx) => (
            <text
              key={idx}
              x={textX}
              y={
                (isBanner ? H * 0.38 : H * (headlineLines.length > 1 ? 0.725 : 0.745)) +
                idx * Math.round(headlineSize * 0.78)
              }
              textAnchor="middle"
              fill={palette.ink}
              fontFamily={fonts.displayFamily}
              fontSize={Math.round(headlineSize * 0.68)}
              fontWeight="700"
              letterSpacing="1.5"
            >
              {line}
            </text>
          ))}
        </g>

        {design.fields.recipient.trim() && (
          <g onClick={() => handleFieldClick('recipient')} style={fieldStyle('recipient')}>
            <text
              x={textX}
              y={isBanner ? H * 0.54 : H * (headlineLines.length > 1 ? 0.835 : 0.805)}
              textAnchor="middle"
              fill={palette.accent}
              fontFamily={fonts.displayFamily}
              fontStyle="italic"
              fontSize={Math.round(minDim * 0.026)}
            >
              {design.fields.recipient.slice(0, 42)}
            </text>
          </g>
        )}

        <line
          x1={textX - 84}
          y1={isBanner ? H * 0.61 : H * 0.865}
          x2={textX + 84}
          y2={isBanner ? H * 0.61 : H * 0.865}
          stroke={palette.accent}
          strokeWidth="2"
        />

        <g onClick={() => handleFieldClick('details')} style={fieldStyle('details')}>
          <text
            x={textX}
            y={isBanner ? H * 0.68 : H * 0.905}
            textAnchor="middle"
            fill={palette.muted}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.018)}
            letterSpacing="3"
          >
            {design.fields.details.slice(0, 38)}
          </text>
        </g>

        {design.showCredit && (
          <text
            x={W - pad - 18}
            y={H - pad - 16}
            textAnchor="end"
            fill={palette.muted}
            fontFamily={fonts.monoFamily}
            fontSize="11"
            opacity="0.7"
          >
            PICTURA
          </text>
        )}
      </svg>
    )
  }

  // --- LOGO LAYOUT 2: MODERN GEOMETRIC BRAND MARK ---
  if (template.layout === 'logo-modern') {
    const tileSize = Math.round(minDim * (isBanner ? 0.34 : 0.28))
    const tileX = isBanner ? W * 0.24 - tileSize / 2 : cx - tileSize / 2
    const tileY = isBanner ? H * 0.5 - tileSize / 2 : H * 0.22
    const textX = isBanner ? W * 0.63 : cx

    return (
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${W} ${H}`}
        className={className}
        role="img"
        aria-label={`${design.fields.headline} modern brand logo`}
      >
        <rect x="0" y="0" width={W} height={H} fill={palette.bg} />
        {/* Crisp architectural corner L-ticks */}
        <path
          d={`M${pad},${pad + 36} L${pad},${pad} L${pad + 36},${pad} M${W - pad - 36},${pad} L${W - pad},${pad} L${W - pad},${pad + 36} M${pad},${H - pad - 36} L${pad},${H - pad} L${pad + 36},${H - pad} M${W - pad - 36},${H - pad} L${W - pad},${H - pad} L${W - pad},${H - pad - 36}`}
          fill="none"
          stroke={palette.accent}
          strokeWidth="3"
        />

        {/* Geometric Brand Icon Mark Tile */}
        <rect
          x={tileX}
          y={tileY}
          width={tileSize}
          height={tileSize}
          rx={Math.round(tileSize * 0.16)}
          fill={palette.surface}
          stroke={palette.accent}
          strokeWidth="3"
        />
        <rect
          x={tileX + 12}
          y={tileY + 12}
          width={tileSize - 24}
          height={tileSize - 24}
          rx={Math.round(tileSize * 0.11)}
          fill="none"
          stroke={palette.border}
          strokeWidth="1.5"
        />

        {design.photoDataUrl ? (
          <g>
            <defs>
              <clipPath id={clipId}>
                <rect
                  x={tileX + 14}
                  y={tileY + 14}
                  width={tileSize - 28}
                  height={tileSize - 28}
                  rx={Math.round(tileSize * 0.1)}
                />
              </clipPath>
            </defs>
            <image
              href={design.photoDataUrl}
              x={tileX + 14}
              y={tileY + 14}
              width={tileSize - 28}
              height={tileSize - 28}
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
          </g>
        ) : design.motif === 'none' ? (
          <g onClick={() => handleFieldClick('monogram')} style={fieldStyle('monogram')}>
            <text
              x={tileX + tileSize / 2}
              y={tileY + tileSize * 0.62}
              textAnchor="middle"
              fill={palette.accent}
              fontFamily={fonts.displayFamily}
              fontSize={Math.round(tileSize * 0.4)}
              fontWeight="700"
              letterSpacing="3"
            >
              {monogram}
            </text>
          </g>
        ) : (
          <SeasonalMotif
            motif={design.motif}
            cx={tileX + tileSize / 2}
            cy={tileY + tileSize / 2}
            size={tileSize * 0.68}
            palette={palette}
          />
        )}

        {/* Wordmark Lockup */}
        <g onClick={() => handleFieldClick('kicker')} style={fieldStyle('kicker')}>
          <text
            x={textX}
            y={isBanner ? H * 0.36 : H * 0.58}
            textAnchor="middle"
            fill={palette.accent}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.02)}
            fontWeight="700"
            letterSpacing="4"
          >
            {design.fields.kicker.slice(0, 32)}
          </text>
        </g>

        <g onClick={() => handleFieldClick('headline')} style={fieldStyle('headline')}>
          {headlineLines.map((line, idx) => (
            <text
              key={idx}
              x={textX}
              y={(isBanner ? H * 0.5 : H * 0.68) + idx * Math.round(headlineSize * 0.96)}
              textAnchor="middle"
              fill={palette.ink}
              fontFamily={fonts.displayFamily}
              fontSize={Math.round(headlineSize * 0.92)}
              fontWeight="700"
              letterSpacing="1"
            >
              {line}
            </text>
          ))}
        </g>

        <line
          x1={textX - 64}
          y1={isBanner ? H * 0.62 : H * 0.77}
          x2={textX + 64}
          y2={isBanner ? H * 0.62 : H * 0.77}
          stroke={palette.accentAlt}
          strokeWidth="3"
        />

        <g onClick={() => handleFieldClick('recipient')} style={fieldStyle('recipient')}>
          <text
            x={textX}
            y={isBanner ? H * 0.7 : H * 0.825}
            textAnchor="middle"
            fill={palette.muted}
            fontFamily={fonts.bodyFamily}
            fontSize={Math.round(minDim * 0.027)}
            fontWeight="500"
          >
            {design.fields.recipient.slice(0, 40)}
          </text>
        </g>

        <g onClick={() => handleFieldClick('details')} style={fieldStyle('details')}>
          <text
            x={textX}
            y={isBanner ? H * 0.77 : H * 0.88}
            textAnchor="middle"
            fill={palette.muted}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.017)}
            letterSpacing="3"
          >
            {design.fields.details.slice(0, 42)}
          </text>
        </g>

        {design.showCredit && (
          <text
            x={W - pad - 14}
            y={H - pad - 12}
            textAnchor="end"
            fill={palette.muted}
            fontFamily={fonts.monoFamily}
            fontSize="11"
            opacity="0.7"
          >
            PICTURA
          </text>
        )}
      </svg>
    )
  }

  // --- LAYOUT 3: SWISS / BAUHAUS POSTER ---
  if (template.layout === 'swiss-poster') {
    const headerH = Math.round(H * (isBanner ? 0.34 : 0.3))
    return (
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${W} ${H}`}
        className={className}
        role="img"
        aria-label={`${design.fields.headline} Swiss poster flyer`}
      >
        <rect x="0" y="0" width={W} height={H} fill={palette.bg} />
        {/* Top solid architectural color band */}
        <rect x="0" y="0" width={W} height={headerH} fill={palette.accent} />
        {/* Contrasting geometric accent strip */}
        <rect x="0" y={headerH} width={W} height="12" fill={palette.accentAlt} />

        {/* Massive typographic numeral / monogram in top-left */}
        <g onClick={() => handleFieldClick('monogram')} style={fieldStyle('monogram')}>
          <text
            x={pad + 8}
            y={headerH - 26}
            fill={palette.bg}
            fontFamily={fonts.displayFamily}
            fontSize={Math.round(headerH * (monogram.length > 2 ? 0.44 : 0.68))}
            fontWeight="800"
            letterSpacing="-2"
          >
            {monogram}
          </text>
        </g>

        {/* Crisp motif medallion in top-right */}
        <circle
          cx={W - pad - Math.round(headerH * 0.36)}
          cy={headerH * 0.5}
          r={Math.round(headerH * 0.32)}
          fill={palette.bg}
        />
        <SeasonalMotif
          motif={design.motif}
          cx={W - pad - Math.round(headerH * 0.36)}
          cy={headerH * 0.5}
          size={Math.round(headerH * 0.5)}
          palette={palette}
        />

        {/* Kicker */}
        <g onClick={() => handleFieldClick('kicker')} style={fieldStyle('kicker')}>
          <text
            x={pad + 8}
            y={headerH + Math.round(H * 0.075)}
            fill={palette.accent}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.021)}
            fontWeight="700"
            letterSpacing="3.5"
          >
            {design.fields.kicker.slice(0, 42)}
          </text>
        </g>

        {/* Bold Left-Aligned Display Headline */}
        <g onClick={() => handleFieldClick('headline')} style={fieldStyle('headline')}>
          {headlineLines.map((line, idx) => (
            <text
              key={idx}
              x={pad + 8}
              y={headerH + Math.round(H * 0.165) + idx * Math.round(headlineSize * 1.05)}
              fill={palette.ink}
              fontFamily={fonts.displayFamily}
              fontSize={Math.round(headlineSize * 1.04)}
              fontWeight="800"
              letterSpacing="-1.5"
            >
              {line}
            </text>
          ))}
        </g>

        {/* Hairline Swiss divider */}
        <line
          x1={pad + 8}
          y1={headerH + Math.round(H * (headlineLines.length > 1 ? 0.305 : 0.24))}
          x2={W - pad - 8}
          y2={headerH + Math.round(H * (headlineLines.length > 1 ? 0.305 : 0.24))}
          stroke={palette.border}
          strokeWidth="2"
        />

        {/* Recipient / Sub-headline */}
        <g onClick={() => handleFieldClick('recipient')} style={fieldStyle('recipient')}>
          <text
            x={pad + 8}
            y={headerH + Math.round(H * (headlineLines.length > 1 ? 0.365 : 0.305))}
            fill={palette.accentAlt}
            fontFamily={fonts.displayFamily}
            fontSize={Math.round(minDim * 0.032)}
            fontWeight="700"
          >
            {design.fields.recipient.slice(0, 42)}
          </text>
        </g>

        {/* Message body */}
        <g onClick={() => handleFieldClick('message')} style={fieldStyle('message')}>
          {messageLines.map((line, idx) => (
            <text
              key={idx}
              x={pad + 8}
              y={
                headerH +
                Math.round(H * (headlineLines.length > 1 ? 0.425 : 0.365)) +
                idx * Math.round(minDim * 0.038)
              }
              fill={palette.muted}
              fontFamily={fonts.bodyFamily}
              fontSize={Math.round(minDim * 0.025)}
            >
              {line}
            </text>
          ))}
        </g>

        {/* Bottom structured Swiss info bar */}
        <rect
          x={pad + 8}
          y={H - pad - Math.round(H * 0.12)}
          width={W - (pad + 8) * 2}
          height={Math.round(H * 0.1)}
          rx="8"
          fill={palette.surface}
          stroke={palette.border}
          strokeWidth="1.5"
        />
        <g onClick={() => handleFieldClick('details')} style={fieldStyle('details')}>
          <text
            x={pad + 28}
            y={H - pad - Math.round(H * 0.072)}
            fill={palette.ink}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.02)}
            fontWeight="700"
            letterSpacing="2"
          >
            {design.fields.details.slice(0, 42)}
          </text>
        </g>
        <g onClick={() => handleFieldClick('signature')} style={fieldStyle('signature')}>
          <text
            x={pad + 28}
            y={H - pad - Math.round(H * 0.036)}
            fill={palette.muted}
            fontFamily={fonts.bodyFamily}
            fontSize={Math.round(minDim * 0.021)}
          >
            {design.fields.signature.slice(0, 46)}
          </text>
        </g>

        {design.showCredit && (
          <text
            x={W - pad - 20}
            y={H - pad - Math.round(H * 0.036)}
            textAnchor="end"
            fill={palette.muted}
            fontFamily={fonts.monoFamily}
            fontSize="11"
            opacity="0.7"
          >
            PICTURA
          </text>
        )}
      </svg>
    )
  }

  // --- LAYOUT 4: KEEPSAKE PHOTO / LOVED-ONE POLAROID CARD ---
  if (template.layout === 'keepsake-photo') {
    const framePad = pad + 12
    const photoX = framePad + 16
    const photoY = isBanner ? framePad + 16 : framePad + 54
    const photoW = isBanner ? Math.round(W * 0.42) : W - (framePad + 16) * 2
    const photoH = isBanner ? H - (framePad + 16) * 2 : Math.round(H * (isStory ? 0.36 : 0.4))
    const textCenterX = isBanner ? photoX + photoW + (W - framePad - (photoX + photoW)) / 2 : cx
    const textStartY = isBanner ? H * 0.25 : photoY + photoH + Math.round(H * 0.075)

    return (
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${W} ${H}`}
        className={className}
        role="img"
        aria-label={`${design.fields.headline} keepsake card`}
      >
        <rect x="0" y="0" width={W} height={H} fill={palette.bg} />
        <rect
          x={framePad}
          y={framePad}
          width={W - framePad * 2}
          height={H - framePad * 2}
          rx="14"
          fill={palette.surface}
          stroke={palette.border}
          strokeWidth="2"
        />

        {/* Top archival kicker */}
        {!isBanner && (
          <g onClick={() => handleFieldClick('kicker')} style={fieldStyle('kicker')}>
            <text
              x={cx}
              y={framePad + 34}
              textAnchor="middle"
              fill={palette.accent}
              fontFamily={fonts.monoFamily}
              fontSize={Math.round(minDim * 0.019)}
              fontWeight="700"
              letterSpacing="3.5"
            >
              {design.fields.kicker.slice(0, 36)}
            </text>
          </g>
        )}

        {/* Photo / Vector Keepsake Frame */}
        <rect
          x={photoX}
          y={photoY}
          width={photoW}
          height={photoH}
          rx="10"
          fill={palette.bg}
          stroke={palette.border}
          strokeWidth="2"
        />
        {design.photoDataUrl ? (
          <g>
            <defs>
              <clipPath id={clipId}>
                <rect x={photoX + 4} y={photoY + 4} width={photoW - 8} height={photoH - 8} rx="8" />
              </clipPath>
            </defs>
            <image
              href={design.photoDataUrl}
              x={photoX + 4}
              y={photoY + 4}
              width={photoW - 8}
              height={photoH - 8}
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
          </g>
        ) : (
          <g>
            {/* Geometric archival decorative matting when no photo uploaded */}
            <rect
              x={photoX + 18}
              y={photoY + 18}
              width={photoW - 36}
              height={photoH - 36}
              rx="6"
              fill="none"
              stroke={palette.accent}
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            <SeasonalMotif
              motif={design.motif === 'none' ? 'heart' : design.motif}
              cx={photoX + photoW / 2}
              cy={photoY + photoH * 0.46}
              size={Math.min(photoW, photoH) * 0.56}
              palette={palette}
            />
            <text
              x={photoX + photoW / 2}
              y={photoY + photoH * 0.84}
              textAnchor="middle"
              fill={palette.muted}
              fontFamily={fonts.monoFamily}
              fontSize={Math.round(minDim * 0.018)}
              letterSpacing="3"
            >
              {monogram} · 2026
            </text>
          </g>
        )}

        {/* Text area */}
        {isBanner && (
          <g onClick={() => handleFieldClick('kicker')} style={fieldStyle('kicker')}>
            <text
              x={textCenterX}
              y={textStartY - 36}
              textAnchor="middle"
              fill={palette.accent}
              fontFamily={fonts.monoFamily}
              fontSize={Math.round(minDim * 0.02)}
              fontWeight="700"
              letterSpacing="3"
            >
              {design.fields.kicker.slice(0, 32)}
            </text>
          </g>
        )}

        <g onClick={() => handleFieldClick('recipient')} style={fieldStyle('recipient')}>
          <text
            x={textCenterX}
            y={textStartY}
            textAnchor="middle"
            fill={palette.accentAlt}
            fontFamily={fonts.displayFamily}
            fontStyle="italic"
            fontSize={Math.round(minDim * 0.032)}
          >
            {design.fields.recipient.slice(0, 34)}
          </text>
        </g>

        <g onClick={() => handleFieldClick('headline')} style={fieldStyle('headline')}>
          {headlineLines.map((line, idx) => (
            <text
              key={idx}
              x={textCenterX}
              y={textStartY + Math.round(minDim * 0.072) + idx * Math.round(headlineSize * 0.92)}
              textAnchor="middle"
              fill={palette.ink}
              fontFamily={fonts.displayFamily}
              fontSize={Math.round(headlineSize * 0.84)}
              fontWeight="700"
            >
              {line}
            </text>
          ))}
        </g>

        <g onClick={() => handleFieldClick('message')} style={fieldStyle('message')}>
          {messageLines.map((line, idx) => (
            <text
              key={idx}
              x={textCenterX}
              y={
                textStartY +
                Math.round(minDim * (headlineLines.length > 1 ? 0.195 : 0.135)) +
                idx * Math.round(minDim * 0.036)
              }
              textAnchor="middle"
              fill={palette.muted}
              fontFamily={fonts.bodyFamily}
              fontSize={Math.round(minDim * 0.024)}
            >
              {line}
            </text>
          ))}
        </g>

        <line
          x1={textCenterX - 60}
          y1={H - framePad - 76}
          x2={textCenterX + 60}
          y2={H - framePad - 76}
          stroke={palette.accent}
          strokeWidth="2"
        />

        <g onClick={() => handleFieldClick('signature')} style={fieldStyle('signature')}>
          <text
            x={textCenterX}
            y={H - framePad - 46}
            textAnchor="middle"
            fill={palette.ink}
            fontFamily={fonts.displayFamily}
            fontStyle="italic"
            fontSize={Math.round(minDim * 0.028)}
            fontWeight="600"
          >
            {design.fields.signature.slice(0, 38)}
          </text>
        </g>

        <g onClick={() => handleFieldClick('details')} style={fieldStyle('details')}>
          <text
            x={textCenterX}
            y={H - framePad - 20}
            textAnchor="middle"
            fill={palette.muted}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.015)}
            letterSpacing="2.5"
          >
            {design.fields.details.slice(0, 40)}
          </text>
        </g>
      </svg>
    )
  }

  // --- LAYOUT 5: ARCH DECO FLYER ---
  if (template.layout === 'arch-deco') {
    const innerPad = pad + 18
    const archTopY = innerPad + 24
    const archR = Math.round((W - innerPad * 2) / 2)
    const archStartY = Math.min(archTopY + archR, Math.round(H * 0.44))

    return (
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${W} ${H}`}
        className={className}
        role="img"
        aria-label={`${design.fields.headline} Art Deco flyer`}
      >
        <rect x="0" y="0" width={W} height={H} fill={palette.bg} />
        {/* Outer frame */}
        <rect
          x={pad}
          y={pad}
          width={W - pad * 2}
          height={H - pad * 2}
          fill="none"
          stroke={palette.accent}
          strokeWidth="2.5"
        />

        {/* Cathedral / Art Deco Arch Outline */}
        <path
          d={`M ${innerPad},${H - innerPad} L ${innerPad},${archStartY} A ${archR},${archStartY - archTopY} 0 0 1 ${W - innerPad},${archStartY} L ${W - innerPad},${H - innerPad} Z`}
          fill={palette.surface}
          stroke={palette.accent}
          strokeWidth="2"
        />

        {/* Geometric Art Deco rays at top of arch */}
        {[-36, -18, 0, 18, 36].map((angle) => (
          <line
            key={angle}
            x1={cx}
            y1={archTopY + 12}
            x2={cx + Math.sin((angle * Math.PI) / 180) * 110}
            y2={archTopY + 12 + Math.cos((angle * Math.PI) / 180) * 110}
            stroke={palette.border}
            strokeWidth="1.2"
          />
        ))}

        {/* Motif inside crown of arch */}
        <SeasonalMotif
          motif={design.motif}
          cx={cx}
          cy={isBanner ? H * 0.24 : H * 0.22}
          size={Math.round(minDim * 0.16)}
          palette={palette}
        />

        {/* Kicker */}
        <g onClick={() => handleFieldClick('kicker')} style={fieldStyle('kicker')}>
          <text
            x={cx}
            y={isBanner ? H * 0.39 : H * 0.35}
            textAnchor="middle"
            fill={palette.accent}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.019)}
            fontWeight="700"
            letterSpacing="4"
          >
            {design.fields.kicker.slice(0, 38)}
          </text>
        </g>

        {/* Headline */}
        <g onClick={() => handleFieldClick('headline')} style={fieldStyle('headline')}>
          {headlineLines.map((line, idx) => (
            <text
              key={idx}
              x={cx}
              y={(isBanner ? H * 0.5 : H * 0.44) + idx * Math.round(headlineSize * 1.02)}
              textAnchor="middle"
              fill={palette.ink}
              fontFamily={fonts.displayFamily}
              fontSize={headlineSize}
              fontWeight="700"
              letterSpacing="1"
            >
              {line}
            </text>
          ))}
        </g>

        {/* Recipient / Subtitle */}
        <g onClick={() => handleFieldClick('recipient')} style={fieldStyle('recipient')}>
          {recipientLines.map((line, idx) => (
            <text
              key={idx}
              x={cx}
              y={
                (isBanner ? H * 0.62 : H * (headlineLines.length > 1 ? 0.59 : 0.525)) +
                idx * Math.round(minDim * 0.035)
              }
              textAnchor="middle"
              fill={palette.accent}
              fontFamily={fonts.displayFamily}
              fontStyle="italic"
              fontSize={Math.round(minDim * 0.03)}
            >
              {line}
            </text>
          ))}
        </g>

        {/* Message */}
        <g onClick={() => handleFieldClick('message')} style={fieldStyle('message')}>
          {messageLines.map((line, idx) => (
            <text
              key={idx}
              x={cx}
              y={
                (isBanner ? H * 0.71 : H * (headlineLines.length > 1 ? 0.67 : 0.615)) +
                idx * Math.round(minDim * 0.037)
              }
              textAnchor="middle"
              fill={palette.muted}
              fontFamily={fonts.bodyFamily}
              fontSize={Math.round(minDim * 0.024)}
            >
              {line}
            </text>
          ))}
        </g>

        {/* Solid plaque for Event Date/Details */}
        <rect
          x={cx - Math.round(W * 0.34)}
          y={H - innerPad - Math.round(H * 0.145)}
          width={Math.round(W * 0.68)}
          height={Math.round(H * 0.058)}
          rx="6"
          fill={palette.accent}
        />
        <g onClick={() => handleFieldClick('details')} style={fieldStyle('details')}>
          <text
            x={cx}
            y={H - innerPad - Math.round(H * 0.107)}
            textAnchor="middle"
            fill={palette.bg}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.019)}
            fontWeight="700"
            letterSpacing="2.5"
          >
            {design.fields.details.slice(0, 38)}
          </text>
        </g>

        {/* Signature */}
        <g onClick={() => handleFieldClick('signature')} style={fieldStyle('signature')}>
          <text
            x={cx}
            y={H - innerPad - Math.round(H * 0.042)}
            textAnchor="middle"
            fill={palette.ink}
            fontFamily={fonts.bodyFamily}
            fontSize={Math.round(minDim * 0.022)}
            fontWeight="500"
          >
            {design.fields.signature.slice(0, 44)}
          </text>
        </g>
      </svg>
    )
  }

  // --- LAYOUT 6: POSTAGE STAMP EDITORIAL ---
  if (template.layout === 'stamp-editorial') {
    const perfStep = 36
    const hCount = Math.floor((W - 40) / perfStep)
    const vCount = Math.floor((H - 40) / perfStep)
    const innerPad = pad + 20

    return (
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${W} ${H}`}
        className={className}
        role="img"
        aria-label={`${design.fields.headline} editorial stamp card`}
      >
        {/* Outer contrasting stamp backing */}
        <rect x="0" y="0" width={W} height={H} fill={palette.surface} />
        {/* Inner postage card */}
        <rect x={24} y={24} width={W - 48} height={H - 48} fill={palette.bg} />
        {/* Crisp perforated scallop edges */}
        {Array.from({ length: hCount + 1 }).map((_, i) => (
          <React.Fragment key={`h-${i}`}>
            <circle cx={24 + i * perfStep} cy={24} r={8} fill={palette.surface} />
            <circle cx={24 + i * perfStep} cy={H - 24} r={8} fill={palette.surface} />
          </React.Fragment>
        ))}
        {Array.from({ length: vCount + 1 }).map((_, i) => (
          <React.Fragment key={`v-${i}`}>
            <circle cx={24} cy={24 + i * perfStep} r={8} fill={palette.surface} />
            <circle cx={W - 24} cy={24 + i * perfStep} r={8} fill={palette.surface} />
          </React.Fragment>
        ))}

        {/* Inner hairline stamp frame */}
        <rect
          x={innerPad}
          y={innerPad}
          width={W - innerPad * 2}
          height={H - innerPad * 2}
          fill="none"
          stroke={palette.border}
          strokeWidth="2"
        />

        {/* Top Header Row: Kicker left, circular Postmark right */}
        <g onClick={() => handleFieldClick('kicker')} style={fieldStyle('kicker')}>
          <text
            x={innerPad + 28}
            y={innerPad + 46}
            fill={palette.accent}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.019)}
            fontWeight="700"
            letterSpacing="3"
          >
            {design.fields.kicker.slice(0, 28)}
          </text>
        </g>

        {/* Postmark Seal */}
        <g transform={`translate(${W - innerPad - 58}, ${innerPad + 54})`}>
          <circle cx="0" cy="0" r="34" fill="none" stroke={palette.accentAlt} strokeWidth="2" />
          <circle cx="0" cy="0" r="27" fill="none" stroke={palette.accentAlt} strokeWidth="1" strokeDasharray="3 3" />
          <text
            x="0"
            y="5"
            textAnchor="middle"
            fill={palette.accentAlt}
            fontFamily={fonts.monoFamily}
            fontSize="13"
            fontWeight="700"
          >
            {monogram}
          </text>
        </g>

        <line
          x1={innerPad + 28}
          y1={innerPad + 102}
          x2={W - innerPad - 28}
          y2={innerPad + 102}
          stroke={palette.border}
          strokeWidth="1.5"
        />

        {/* Central Motif */}
        <SeasonalMotif
          motif={design.motif}
          cx={cx}
          cy={isBanner ? H * 0.36 : H * 0.34}
          size={Math.round(minDim * 0.2)}
          palette={palette}
        />

        {/* Headline */}
        <g onClick={() => handleFieldClick('headline')} style={fieldStyle('headline')}>
          {headlineLines.map((line, idx) => (
            <text
              key={idx}
              x={cx}
              y={(isBanner ? H * 0.56 : H * 0.53) + idx * Math.round(headlineSize * 1.0)}
              textAnchor="middle"
              fill={palette.ink}
              fontFamily={fonts.displayFamily}
              fontSize={Math.round(headlineSize * 0.94)}
              fontWeight="700"
            >
              {line}
            </text>
          ))}
        </g>

        {/* Recipient */}
        <g onClick={() => handleFieldClick('recipient')} style={fieldStyle('recipient')}>
          <text
            x={cx}
            y={isBanner ? H * 0.67 : H * (headlineLines.length > 1 ? 0.665 : 0.6)}
            textAnchor="middle"
            fill={palette.accent}
            fontFamily={fonts.displayFamily}
            fontStyle="italic"
            fontSize={Math.round(minDim * 0.031)}
          >
            {design.fields.recipient.slice(0, 36)}
          </text>
        </g>

        {/* Message */}
        <g onClick={() => handleFieldClick('message')} style={fieldStyle('message')}>
          {messageLines.map((line, idx) => (
            <text
              key={idx}
              x={cx}
              y={
                (isBanner ? H * 0.74 : H * (headlineLines.length > 1 ? 0.73 : 0.67)) +
                idx * Math.round(minDim * 0.036)
              }
              textAnchor="middle"
              fill={palette.muted}
              fontFamily={fonts.bodyFamily}
              fontSize={Math.round(minDim * 0.024)}
            >
              {line}
            </text>
          ))}
        </g>

        {/* Bottom footer divider */}
        <line
          x1={innerPad + 28}
          y1={H - innerPad - 64}
          x2={W - innerPad - 28}
          y2={H - innerPad - 64}
          stroke={palette.border}
          strokeWidth="1.5"
        />
        <g onClick={() => handleFieldClick('details')} style={fieldStyle('details')}>
          <text
            x={innerPad + 28}
            y={H - innerPad - 28}
            fill={palette.muted}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.017)}
            letterSpacing="2"
          >
            {design.fields.details.slice(0, 26)}
          </text>
        </g>
        <g onClick={() => handleFieldClick('signature')} style={fieldStyle('signature')}>
          <text
            x={W - innerPad - 28}
            y={H - innerPad - 28}
            textAnchor="end"
            fill={palette.ink}
            fontFamily={fonts.displayFamily}
            fontStyle="italic"
            fontSize={Math.round(minDim * 0.023)}
            fontWeight="600"
          >
            {design.fields.signature.slice(0, 32)}
          </text>
        </g>
      </svg>
    )
  }

  // --- LAYOUT 7 & 8: WREATH LETTERPRESS & CLASSIC INVITE ---
  const isInvite = template.layout === 'classic-invite'
  const innerPad = pad + 14

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      role="img"
      aria-label={`${design.fields.headline} celebration card`}
    >
      <rect x="0" y="0" width={W} height={H} fill={palette.bg} />

      {/* Outer crisp letterpress border */}
      <rect
        x={pad}
        y={pad}
        width={W - pad * 2}
        height={H - pad * 2}
        fill="none"
        stroke={palette.accent}
        strokeWidth="2.5"
      />
      <rect
        x={innerPad}
        y={innerPad}
        width={W - innerPad * 2}
        height={H - innerPad * 2}
        fill={isInvite ? palette.surface : 'none'}
        stroke={palette.border}
        strokeWidth="1.5"
      />

      {/* Corner ornamental diamonds */}
      {[
        [innerPad, innerPad],
        [W - innerPad, innerPad],
        [innerPad, H - innerPad],
        [W - innerPad, H - innerPad],
      ].map(([x, y], i) => (
        <polygon
          key={i}
          points={`${x},${y - 8} ${x + 8},${y} ${x},${y + 8} ${x - 8},${y}`}
          fill={palette.accent}
        />
      ))}

      {/* Top Kicker */}
      <g onClick={() => handleFieldClick('kicker')} style={fieldStyle('kicker')}>
        <text
          x={cx}
          y={innerPad + Math.round(H * 0.068)}
          textAnchor="middle"
          fill={palette.accent}
          fontFamily={fonts.monoFamily}
          fontSize={Math.round(minDim * 0.019)}
          fontWeight="700"
          letterSpacing="4"
        >
          {design.fields.kicker.slice(0, 38)}
        </text>
      </g>

      {/* Centerpiece Motif or Uploaded Photo Medallion */}
      {design.photoDataUrl ? (
        <g>
          <defs>
            <clipPath id={clipId}>
              <circle
                cx={cx}
                cy={isBanner ? H * 0.3 : H * 0.26}
                r={Math.round(minDim * 0.11)}
              />
            </clipPath>
          </defs>
          <circle
            cx={cx}
            cy={isBanner ? H * 0.3 : H * 0.26}
            r={Math.round(minDim * 0.116)}
            fill="none"
            stroke={palette.accent}
            strokeWidth="3"
          />
          <image
            href={design.photoDataUrl}
            x={cx - Math.round(minDim * 0.11)}
            y={(isBanner ? H * 0.3 : H * 0.26) - Math.round(minDim * 0.11)}
            width={Math.round(minDim * 0.22)}
            height={Math.round(minDim * 0.22)}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clipId})`}
          />
        </g>
      ) : (
        <SeasonalMotif
          motif={design.motif}
          cx={cx}
          cy={isBanner ? H * 0.3 : H * (isSquare ? 0.26 : 0.255)}
          size={Math.round(minDim * (isBanner ? 0.17 : 0.21))}
          palette={palette}
        />
      )}

      {/* Headline */}
      <g onClick={() => handleFieldClick('headline')} style={fieldStyle('headline')}>
        {headlineLines.map((line, idx) => (
          <text
            key={idx}
            x={cx}
            y={
              (isBanner ? H * 0.49 : H * (headlineLines.length > 1 ? 0.43 : 0.455)) +
              idx * Math.round(headlineSize * 0.98)
            }
            textAnchor="middle"
            fill={palette.ink}
            fontFamily={fonts.displayFamily}
            fontSize={headlineSize}
            fontWeight="700"
          >
            {line}
          </text>
        ))}
      </g>

      {/* Recipient / Subtitle */}
      <g onClick={() => handleFieldClick('recipient')} style={fieldStyle('recipient')}>
        {recipientLines.map((line, idx) => (
          <text
            key={idx}
            x={cx}
            y={
              (isBanner ? H * 0.59 : H * (headlineLines.length > 1 ? 0.575 : 0.53)) +
              idx * Math.round(minDim * 0.036)
            }
            textAnchor="middle"
            fill={palette.accent}
            fontFamily={fonts.displayFamily}
            fontStyle="italic"
            fontSize={Math.round(minDim * 0.031)}
          >
            {line}
          </text>
        ))}
      </g>

      {/* Hairline center divider with diamond */}
      <line
        x1={cx - 110}
        y1={isBanner ? H * 0.635 : H * (headlineLines.length > 1 ? 0.625 : 0.58)}
        x2={cx + 110}
        y2={isBanner ? H * 0.635 : H * (headlineLines.length > 1 ? 0.625 : 0.58)}
        stroke={palette.border}
        strokeWidth="1.5"
      />
      <polygon
        points={`${cx},${(isBanner ? H * 0.635 : H * (headlineLines.length > 1 ? 0.625 : 0.58)) - 5} ${cx + 5},${isBanner ? H * 0.635 : H * (headlineLines.length > 1 ? 0.625 : 0.58)} ${cx},${(isBanner ? H * 0.635 : H * (headlineLines.length > 1 ? 0.625 : 0.58)) + 5} ${cx - 5},${isBanner ? H * 0.635 : H * (headlineLines.length > 1 ? 0.625 : 0.58)}`}
        fill={palette.accentAlt}
      />

      {/* Heartfelt Message */}
      <g onClick={() => handleFieldClick('message')} style={fieldStyle('message')}>
        {messageLines.map((line, idx) => (
          <text
            key={idx}
            x={cx}
            y={
              (isBanner ? H * 0.7 : H * (headlineLines.length > 1 ? 0.68 : 0.64)) +
              idx * Math.round(minDim * 0.037)
            }
            textAnchor="middle"
            fill={palette.muted}
            fontFamily={fonts.bodyFamily}
            fontSize={Math.round(minDim * 0.025)}
          >
            {line}
          </text>
        ))}
      </g>

      {/* Structured Event / Date Bar */}
      {isInvite ? (
        <g>
          <rect
            x={cx - Math.round(W * 0.34)}
            y={H - innerPad - Math.round(H * 0.14)}
            width={Math.round(W * 0.68)}
            height={Math.round(H * 0.056)}
            rx="6"
            fill={palette.bg}
            stroke={palette.accent}
            strokeWidth="1.5"
          />
          <g onClick={() => handleFieldClick('details')} style={fieldStyle('details')}>
            <text
              x={cx}
              y={H - innerPad - Math.round(H * 0.104)}
              textAnchor="middle"
              fill={palette.ink}
              fontFamily={fonts.monoFamily}
              fontSize={Math.round(minDim * 0.019)}
              fontWeight="700"
              letterSpacing="2.2"
            >
              {design.fields.details.slice(0, 40)}
            </text>
          </g>
        </g>
      ) : (
        <g onClick={() => handleFieldClick('details')} style={fieldStyle('details')}>
          <text
            x={cx}
            y={H - innerPad - Math.round(H * 0.092)}
            textAnchor="middle"
            fill={palette.accent}
            fontFamily={fonts.monoFamily}
            fontSize={Math.round(minDim * 0.018)}
            fontWeight="700"
            letterSpacing="3"
          >
            {design.fields.details.slice(0, 40)}
          </text>
        </g>
      )}

      {/* Signature */}
      <g onClick={() => handleFieldClick('signature')} style={fieldStyle('signature')}>
        <text
          x={cx}
          y={H - innerPad - Math.round(H * 0.04)}
          textAnchor="middle"
          fill={palette.ink}
          fontFamily={fonts.displayFamily}
          fontStyle="italic"
          fontSize={Math.round(minDim * 0.026)}
          fontWeight="600"
        >
          {design.fields.signature.slice(0, 44)}
        </text>
      </g>

      {design.showCredit && (
        <text
          x={W - innerPad - 16}
          y={H - innerPad - 14}
          textAnchor="end"
          fill={palette.muted}
          fontFamily={fonts.monoFamily}
          fontSize="11"
          opacity="0.7"
        >
          PICTURA
        </text>
      )}
    </svg>
  )
}
