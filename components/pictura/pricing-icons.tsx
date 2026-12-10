import * as React from 'react'

/**
 * Pricing page icon set.
 *
 * Drawn on the same contract as the studio set (components/pictura/voice-studio-icons.tsx):
 * 24px grid shown through a 21px window, 1.5px rounded stroke, currentColor, and small
 * sparkle / sound-wave accents on the product glyphs. Flat by contract: no filters,
 * shadows or gradient paint.
 */
export type PricingIconProps = React.SVGProps<SVGSVGElement> & { strokeWidth?: number | string }
export type PricingIcon = React.ForwardRefExoticComponent<PricingIconProps & React.RefAttributes<SVGSVGElement>>

/** A four-point sparkle centred on (x, y), drawn as a filled accent. */
const spark = (x: number, y: number, r: number) => {
  const k = r * 0.2
  return `M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z`
}
const Spark = ({ x, y, r = 2.6 }: { x: number; y: number; r?: number }) => (
  <path d={spark(x, y, r)} fill="currentColor" strokeWidth={0.6} />
)

function icon(name: string, body: React.ReactNode): PricingIcon {
  const Component = React.forwardRef<SVGSVGElement, PricingIconProps>(function PricingIconSvg(
    { strokeWidth = 1.5, ...props },
    ref,
  ) {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        width={24}
        height={24}
        viewBox="1.5 1.5 21 21"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        data-pricing-icon={name}
        {...props}
      >
        {body}
      </svg>
    )
  })
  Component.displayName = name
  return Component
}

export const CheckIcon = icon('check', <path d="M5.75 12.5l4 4L18.25 8" />)
export const ArrowRightIcon = icon('arrow-right', <path d="M4.75 12h14.5M13.5 6.25 19.25 12l-5.75 5.75" />)
export const PlusIcon = icon('plus', <path d="M12 5.25v13.5M5.25 12h13.5" />)
export const SparkIcon = icon('spark', <Spark x={12} y={12} r={7.5} />)

/** Browser window with a sparkle: Pictura Studio. */
export const StudioWindowIcon = icon('studio', <>
  <path d="M20.25 11V6.75a3 3 0 0 0-3-3H6.75a3 3 0 0 0-3 3v10.5a3 3 0 0 0 3 3h4.75" />
  <path d="M3.75 8.25h16.5" />
  <path d="M6.75 6h.01M9 6h.01" />
  <Spark x={17.5} y={17.5} r={3.25} />
</>)

/** Code brackets with a key bit: Developer API. */
export const ApiKeyIcon = icon('api', <>
  <path d="M8 7.5 3.75 12 8 16.5" />
  <path d="M12.6 5.25 10.4 13" />
  <circle cx="16.25" cy="9.25" r="2.75" />
  <path d="M16.25 12v8.25M16.25 16.25h2.5M16.25 19h1.75" />
</>)

/** Photo with a sparkle: foundational image model. */
export const ImageSparkIcon = icon('image', <>
  <path d="M20.25 11V6.75a3 3 0 0 0-3-3H6.75a3 3 0 0 0-3 3v10.5a3 3 0 0 0 3 3h4.75" />
  <circle cx="8.75" cy="8.75" r="1.6" />
  <path d="M3.9 15.6 7.5 12a1.4 1.4 0 0 1 2 0l1.75 1.75" />
  <Spark x={17.5} y={17.5} r={3.25} />
</>)

/** Lens with a speed tick: flagship turbo model. */
export const ApertureIcon = icon('aperture', <>
  <circle cx="12" cy="12" r="8.25" />
  <path d="M14.6 4.2 11 10.5M19.9 11 12.6 11M17.3 18 13.6 12M9.4 19.8 13 13.5M4.1 13 11.4 13M6.7 6 10.4 12" />
</>)

/** Waveform bubble: audio and voice. */
export const VoiceWaveIcon = icon('voice', <>
  <path d="M20.25 11.5a8.25 8.25 0 0 1-11.9 7.4L3.75 20.25l1.35-4.4A8.25 8.25 0 1 1 20.25 11.5z" />
  <path d="M8.5 10.25v2.5M11 8.25v6.5M13.5 9.5v4M16 10.75v1.5" />
</>)

/** Type mark in a frame: precision typography model. */
export const TypeFrameIcon = icon('precision', <>
  <path d="M7.75 3.75h-1a3 3 0 0 0-3 3v1M16.25 3.75h1a3 3 0 0 1 3 3v1M7.75 20.25h-1a3 3 0 0 1-3-3v-1M16.25 20.25h1a3 3 0 0 0 3-3v-1" />
  <path d="M8.25 8.25h7.5M12 8.25v7.5M10.5 15.75h3" />
</>)

/** Brush with a sparkle: editorial art model. */
export const BrushSparkIcon = icon('atelier', <>
  <path d="M19.4 4.6a1.6 1.6 0 0 0-2.25 0l-6.9 6.9 2.25 2.25 6.9-6.9a1.6 1.6 0 0 0 0-2.25z" />
  <path d="M10.25 11.5c-2.25 0-3.5 1.4-3.5 3.25 0 1.6-.9 2.6-2.5 3 1 .9 2.5 1.5 4 1.5 2.6 0 4.25-1.75 4.25-4z" />
  <Spark x={6.5} y={6.5} r={2.75} />
</>)

/** Film frame with a play mark: video model. */
export const FilmPlayIcon = icon('video', <>
  <rect x="3.75" y="4.75" width="16.5" height="14.5" rx="3" />
  <path d="M3.75 9h2.5M3.75 15h2.5M17.75 9h2.5M17.75 15h2.5" />
  <path d="M10.5 9.6v4.8a.5.5 0 0 0 .76.43l3.9-2.4a.5.5 0 0 0 0-.86l-3.9-2.4a.5.5 0 0 0-.76.43z" />
</>)

/** Stacked sliders: utility endpoints. */
export const EndpointsIcon = icon('endpoints', <>
  <path d="M4.25 7.25h8.5M17.25 7.25h2.5M4.25 16.75h2.5M11.25 16.75h8.5" />
  <circle cx="15" cy="7.25" r="2.25" />
  <circle cx="9" cy="16.75" r="2.25" />
</>)
