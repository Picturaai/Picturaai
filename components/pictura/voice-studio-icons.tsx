import * as React from 'react'

/**
 * Pictura studio icon set.
 *
 * Composite line icons drawn for the studio surfaces (24px grid shown through a
 * 21px window so glyphs fill their box like the reference, 1.5px rounded
 * stroke, currentColor), several with a small sparkle, plus or sound-wave accent.
 * Generic glyphs keep lucide's export names so studio files swap their import
 * source without touching call sites; product icons have their own names.
 * Flat by contract: no filters, shadows or gradient paint.
 */
export type StudioIconProps = React.SVGProps<SVGSVGElement> & { strokeWidth?: number | string }
export type StudioIcon = React.ForwardRefExoticComponent<StudioIconProps & React.RefAttributes<SVGSVGElement>>

/** A four-point sparkle centred on (x, y), drawn as a filled accent. */
const spark = (x: number, y: number, r: number) => {
  const k = r * 0.2
  return `M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z`
}
const Spark = ({ x, y, r = 2.6, outline = false }: { x: number; y: number; r?: number; outline?: boolean }) => (
  <path d={spark(x, y, r)} fill={outline ? 'none' : 'currentColor'} strokeWidth={outline ? 1.25 : 0.6} />
)

function icon(name: string, body: React.ReactNode): StudioIcon {
  const Component = React.forwardRef<SVGSVGElement, StudioIconProps>(function StudioIconSvg(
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
        data-studio-icon={name}
        {...props}
      >
        {body}
      </svg>
    )
  })
  Component.displayName = name
  return Component
}

/* ── Product icons (studio navigation and tools) ─────────────────────────── */

export const StudioHomeIcon = icon('home', <>
  <path d="M3.75 10.3a2 2 0 0 1 .73-1.55l6.25-5.15a2 2 0 0 1 2.54 0l6.25 5.15a2 2 0 0 1 .73 1.55v8.2a2 2 0 0 1-2 2H5.75a2 2 0 0 1-2-2z" />
  <rect x="9.75" y="13.75" width="4.5" height="4.5" rx="1.25" />
</>)

/** Head profile speaking: Voices. */
export const VoicesIcon = icon('voices', <>
  <path d="M5.25 20.25v-2.9a6.6 6.6 0 0 1 4.35-12.1 6.25 6.25 0 0 1 4.75 5.55l1.2 2.45a.55.55 0 0 1-.5.8h-.95v1.9a1.75 1.75 0 0 1-1.75 1.75H11v2.55" />
  <path d="M17.6 9.6a3.4 3.4 0 0 1 0 4.3" />
  <path d="M19.9 7.6a6.4 6.4 0 0 1 0 8.3" />
</>)

/** Microphone with a sparkle: Create Voice. */
export const CreateVoiceIcon = icon('create-voice', <>
  <path d="M14 7.25v3.75a3.5 3.5 0 0 1-7 0V6.75a3.5 3.5 0 0 1 4.9-3.2" />
  <path d="M4.25 11a6.25 6.25 0 0 0 12.5 0" />
  <path d="M10.5 17.25v3.5" />
  <Spark x={17.75} y={4.75} r={2.75} />
</>)

/** Book tablet with a sound wave: Audiobooks. */
export const AudiobookIcon = icon('audiobooks', <>
  <path d="M16.25 12.25V6.25a3 3 0 0 0-3-3h-6.5a3 3 0 0 0-3 3v11.5a3 3 0 0 0 3 3h6" />
  <path d="M4.25 16.25h8.25" />
  <path d="M8 7.5h4.75" />
  <path d="M16.6 15.4a2.4 2.4 0 0 1 0 3.2" />
  <path d="M18.85 13.6a5.1 5.1 0 0 1 0 6.8" />
</>)

/** Document with a waveform and a T corner: Text to Speech. */
export const TextToSpeechIcon = icon('text-to-speech', <>
  <path d="M11.5 3.75h5.75a3 3 0 0 1 3 3v10.5a3 3 0 0 1-3 3H6.75a3 3 0 0 1-3-3V11.5" />
  <path d="M3.75 3.75h5M6.25 3.75v4.75" />
  <path d="M10.25 11.25v4.25M13.25 8.75v8.5M16.25 10.75v4.25" />
</>)

/** Photo with a lens badge: Image & Video. */
export const ImageVideoIcon = icon('image-video', <>
  <path d="M20.25 10.5V6.75a3 3 0 0 0-3-3H6.75a3 3 0 0 0-3 3v10.5a3 3 0 0 0 3 3h3.75" />
  <circle cx="8.75" cy="8.75" r="1.6" />
  <path d="M3.9 15.6 7.5 12a1.4 1.4 0 0 1 2 0l1.75 1.75" />
  <rect x="13.25" y="13.25" width="7.5" height="7.5" rx="2.25" />
  <circle cx="17" cy="17" r="1.4" />
</>)

export const MoreDotsIcon = icon('more', <>
  <circle cx="5.25" cy="12" r="1.3" fill="currentColor" stroke="none" />
  <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
  <circle cx="18.75" cy="12" r="1.3" fill="currentColor" stroke="none" />
</>)

export const AssetFolderIcon = icon('asset-library', <>
  <path d="M3.75 18.25V6.25a2 2 0 0 1 2-2h3.4a2 2 0 0 1 1.45.62l1.2 1.38h5.45a2 2 0 0 1 2 2v1.5" />
  <path d="M3.75 18.25 6 12.1a2 2 0 0 1 1.88-1.35h12.3a1.2 1.2 0 0 1 1.13 1.6l-2.12 6.05a2 2 0 0 1-1.89 1.35H5.5a1.75 1.75 0 0 1-1.75-1.5z" />
</>)

/** Clock with a back arrow: Generation History. */
export const GenerationHistoryIcon = icon('history', <>
  <path d="M4.1 13.75A8.25 8.25 0 1 0 6.15 6.2L3.75 8.5" />
  <path d="M3.75 4.75V8.5H7.5" />
  <path d="M12 7.75V12l2.75 1.75" />
</>)

/** Disc with a sparkle: Sound Effects. */
export const SoundEffectsIcon = icon('sound-effects', <>
  <path d="M20.2 11.1A8.25 8.25 0 1 0 12.9 20.2" />
  <circle cx="11.25" cy="11.25" r="2.75" />
  <path d="M10.75 11.25h.01" />
  <Spark x={18.25} y={18.25} r={3} />
</>)

/** Waves splitting into branches: Stem Splitter. */
export const StemSplitterIcon = icon('stem-splitter', <>
  <path d="M6.75 6.25a8 8 0 0 0 0 11.5" />
  <path d="M10 8.75a4.5 4.5 0 0 0 0 6.5" />
  <path d="M13.25 12h3l3.5-4.25M16.25 12l3.5 4.25" />
  <path d="M17.5 7.5h2.5V10M17.5 16.5h2.5V14" />
</>)

/** Frame with spoken bars above a text line: Speech to Text. */
export const SpeechToTextIcon = icon('speech-to-text', <>
  <path d="M7.75 4.25h-1a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-10a3 3 0 0 0-3-3h-1" />
  <path d="M10 3v4.5M12 3.5v2.75M14 3v5.5" />
  <path d="M9 15.75h6" />
</>)

/** Circle waveform with a sparkle: Voice Changer. */
export const VoiceChangerIcon = icon('voice-changer', <>
  <path d="M20.2 11.1A8.25 8.25 0 1 0 12.9 20.2" />
  <path d="M7.5 12.5c1-2.5 2-2.5 3 0s2 2.5 3 0 2-2.5 3 0" />
  <Spark x={18.25} y={18.25} r={3} />
</>)

/** Studio stand with a sparkle: the Creative workspace switcher. */
export const CreativeWorkspaceIcon = icon('creative-workspace', <>
  <path d="M6.75 3.75h8.5a1 1 0 0 1 1 1v6a2 2 0 0 1-2 2h-6.5a2 2 0 0 1-2-2v-6a1 1 0 0 1 1-1z" />
  <path d="M9.5 3.75V7M12.75 3.75V6" />
  <path d="M5.75 9.25h10.5" />
  <path d="M9.75 12.75v5.5a1.75 1.75 0 0 0 1.75 1.75h1" />
  <Spark x={17.75} y={17.75} r={3} />
</>)

export const ChevronsUpDownIcon = icon('chevrons-up-down', <>
  <path d="M8.5 9.25 12 5.75l3.5 3.5M8.5 14.75 12 18.25l3.5-3.5" />
</>)

/** The Pictura waveform mark used for the focused player button. */
export const PicturaWaveIcon = icon('pictura-wave', <>
  <path d="M2.75 11.25v1.5M5.25 10v4M7.75 7.75v8.5M10.25 5.25v13.5M12.75 6.75v10.5M15.25 9v6M17.75 10.25v3.5M20.25 11.25v1.5" strokeWidth={1.75} />
</>)

/* ── Actions (More actions sheet, player, story editor, composer) ───────── */

export const EditSparkleIcon = icon('edit', <>
  <path d="M15.6 5.15a2.1 2.1 0 0 1 3 3L8.9 17.85 4.75 19.25l1.4-4.15z" />
  <path d="M13.75 7l3.25 3.25" />
  <Spark x={6} y={5.75} r={2.5} outline />
  <Spark x={18.5} y={18.25} r={2.6} />
</>)

export const RecreateIcon = icon('recreate', <>
  <path d="M19.4 9.25A8 8 0 0 0 5.1 7.6" />
  <path d="M19.75 4.75v4.75H15" />
  <path d="M4.6 14.75a8 8 0 0 0 14.3 1.65" />
  <path d="M4.25 19.25V14.5H9" />
</>)

export const SaveToAssetsIcon = icon('save-to-assets', <>
  <path d="M8.25 3.5h7.5M6 6.5h12" />
  <path d="M12.75 20.25h-6a3 3 0 0 1-3-3v-4.75a3 3 0 0 1 3-3h10.5a3 3 0 0 1 3 3v1.75" />
  <path d="M18 16.25v4.5M15.75 18.5h4.5" />
</>)

export const ListSquaresIcon = icon('list-squares', <>
  <rect x="3.75" y="4.25" width="6" height="6" rx="1.25" />
  <rect x="3.75" y="13.75" width="6" height="6" rx="1.25" />
  <path d="M13.25 5.25h7M13.25 9.25h7M13.25 14.75h7M13.25 18.75h7" />
</>)

/** Bracketed face with a sparkle: emotion and performance cues. */
export const EmotionIcon = icon('emotion', <>
  <path d="M7.25 4.25H6.5A2.75 2.75 0 0 0 3.75 7v.75M16.75 4.25h.75A2.75 2.75 0 0 1 20.25 7v.75M3.75 16.25V17a2.75 2.75 0 0 0 2.75 2.75h.75" />
  <circle cx="12" cy="11.75" r="4" />
  <path d="M10.4 12.85a2 2 0 0 0 3.2 0" />
  <path d="M10.6 10.6h.01M13.4 10.6h.01" strokeWidth={1.9} />
  <Spark x={18.25} y={18} r={2.75} />
</>)

export const VolumeX = icon('volume-x', <>
  <path d="M11 5.25 6.75 9H4.25v6h2.5L11 18.75z" />
  <path d="m16 9.5 5 5M21 9.5l-5 5" />
</>)

export const Maximize2 = icon('maximize', <path d="M14.75 4.25h5v5M9.25 19.75h-5v-5M19.75 4.25l-6 6M4.25 19.75l6-6" />)

export const Minimize2 = icon('minimize', <path d="M19.75 9.25h-5v-5M4.25 14.75h5v5M14.75 9.25l6-6M9.25 14.75l-6 6" />)

export const Mail = icon('mail', <>
  <rect x="3.75" y="5.75" width="16.5" height="12.5" rx="2.5" />
  <path d="m4.5 7.25 7.5 5.5 7.5-5.5" />
</>)

export const Eye = icon('eye', <>
  <path d="M2.75 12S6 5.75 12 5.75 21.25 12 21.25 12 18 18.25 12 18.25 2.75 12 2.75 12z" />
  <circle cx="12" cy="12" r="3" />
</>)

export const EyeOff = icon('eye-off', <>
  <path d="M9.9 6.05A9 9 0 0 1 12 5.75C18 5.75 21.25 12 21.25 12a15 15 0 0 1-2.6 3.35M14.1 14.2a3 3 0 0 1-4.3-4.3M6.6 7.6C4 9.3 2.75 12 2.75 12S6 18.25 12 18.25a9.3 9.3 0 0 0 4.6-1.2" />
  <path d="M3.75 3.75l16.5 16.5" />
</>)

/** Six-dot drag handle: reorder a voice track. */
export const DragDotsIcon = icon('drag-dots', <>
  {[8.5, 12, 15.5].flatMap((y) => [9.5, 14.5].map((x) => (
    <circle key={`${x}-${y}`} cx={x} cy={y} r="1.35" fill="currentColor" stroke="none" />
  )))}
</>)

/** Centred sound wave: empty audio states. */
export const WaveMarkIcon = icon('wave-mark', <>
  <path d="M4 10.5v3M7 8v8M10 5.5v13M13 8.5v7M16 6.5v11M19 10v4" />
</>)

export const PauseCircleIcon = icon('pause-circle', <>
  <circle cx="12" cy="12" r="8.25" />
  <path d="M10 9.25v5.5M14 9.25v5.5" />
</>)

/** Play sheet with a plus: Generate. */
export const GenerateIcon = icon('generate', <>
  <path d="M7.75 5.5 18.25 12 7.75 18.5z" fill="currentColor" strokeWidth={2.25} />
  <path d="M18 15v5.5M15.25 17.75h5.5" strokeWidth={1.75} />
</>)

export const MagicWandIcon = icon('magic-wand', <>
  <path d="M4.35 18.35 15.6 7.1a1.25 1.25 0 0 1 1.77 0l.53.53a1.25 1.25 0 0 1 0 1.77L6.65 20.65a1.25 1.25 0 0 1-1.77 0l-.53-.53a1.25 1.25 0 0 1 0-1.77z" />
  <path d="M13.5 9.2l2.3 2.3" />
  <path d="M8 3.5v3.5M6.25 5.25h3.5M19 13.5V17M17.25 15.25h3.5M14 3.25v1.5M13.25 4h1.5" strokeWidth={1.25} />
</>)

export const UserSparkleIcon = icon('user-sparkle', <>
  <circle cx="10.5" cy="7.75" r="3.75" />
  <path d="M3.75 20.25a6.9 6.9 0 0 1 11-5.6" />
  <Spark x={18.25} y={18.25} r={3} />
</>)

export const ImageStackIcon = icon('image-stack', <>
  <rect x="8.25" y="3.75" width="12" height="12" rx="2.5" />
  <circle cx="12" cy="7.5" r="1.25" />
  <path d="M8.4 13.2l2.6-2.45a1.3 1.3 0 0 1 1.8 0l2.2 2.05 1.25-1.15a1.3 1.3 0 0 1 1.75 0l2.2 2.1" />
  <path d="M5.25 7.75v9a3 3 0 0 0 3 3h9" />
</>)

export const MessageLinesIcon = icon('message-lines', <>
  <path d="M7.5 18.25 4.25 20.5V6.75a3 3 0 0 1 3-3h9.5a3 3 0 0 1 3 3v8.5a3 3 0 0 1-3 3z" />
  <path d="M8.25 8.5h7.5M8.25 12.5h4.75" />
</>)

/* ── Generic glyphs, lucide export names, studio stroke ──────────────────── */

export const Home = StudioHomeIcon
export const History = GenerationHistoryIcon
export const MoreHorizontal = MoreDotsIcon
export const FolderOpen = AssetFolderIcon
export const Pencil = EditSparkleIcon
export const RotateCcw = RecreateIcon
export const RefreshCw = RecreateIcon
export const FolderPlus = SaveToAssetsIcon
export const List = ListSquaresIcon
export const Smile = EmotionIcon
export const MessageSquareText = MessageLinesIcon
export const Type = MagicWandIcon
export const UserRound = UserSparkleIcon
export const Disc3 = StemSplitterIcon
export const Music2 = SoundEffectsIcon
export const Captions = SpeechToTextIcon
export const Users = VoicesIcon

export const Share2 = icon('share', <>
  <circle cx="17.5" cy="5.75" r="2.5" />
  <circle cx="6.25" cy="12" r="2.5" />
  <circle cx="17.5" cy="18.25" r="2.5" />
  <path d="M8.45 10.8l6.85-3.85M8.45 13.2l6.85 3.85" />
</>)

export const Download = icon('download', <>
  <path d="M12 4v10.25M7.75 10 12 14.25 16.25 10" />
  <path d="M4.25 14.25v3a3 3 0 0 0 3 3h9.5a3 3 0 0 0 3-3v-3" />
</>)

export const Upload = icon('upload', <>
  <path d="M12 14.25V4M7.75 8.25 12 4l4.25 4.25" />
  <path d="M4.25 14.25v3a3 3 0 0 0 3 3h9.5a3 3 0 0 0 3-3v-3" />
</>)

export const Trash2 = icon('delete', <>
  <path d="M4.5 6.75h15" />
  <path d="M9.25 6.75v-1.5a1.5 1.5 0 0 1 1.5-1.5h2.5a1.5 1.5 0 0 1 1.5 1.5v1.5" />
  <path d="M6.25 6.75l.75 11.55a2 2 0 0 0 2 1.95h6a2 2 0 0 0 2-1.95l.75-11.55" />
  <path d="M10.25 10.75v5.5M13.75 10.75v5.5" />
</>)

// Rounded gear outline after lucide's `settings` (ISC licence).
export const Settings = icon('settings', <>
  <path d="M12.22 2.75h-.44a1.75 1.75 0 0 0-1.75 1.75v.16a1.75 1.75 0 0 1-.88 1.51l-.38.22a1.75 1.75 0 0 1-1.75 0l-.13-.07a1.75 1.75 0 0 0-2.39.64l-.22.38a1.75 1.75 0 0 0 .64 2.39l.13.08a1.75 1.75 0 0 1 .88 1.51v.45a1.75 1.75 0 0 1-.88 1.52l-.13.08a1.75 1.75 0 0 0-.64 2.39l.22.38a1.75 1.75 0 0 0 2.39.64l.13-.07a1.75 1.75 0 0 1 1.75 0l.38.22a1.75 1.75 0 0 1 .88 1.51v.16a1.75 1.75 0 0 0 1.75 1.75h.44a1.75 1.75 0 0 0 1.75-1.75v-.16a1.75 1.75 0 0 1 .88-1.51l.38-.22a1.75 1.75 0 0 1 1.75 0l.13.07a1.75 1.75 0 0 0 2.39-.64l.22-.39a1.75 1.75 0 0 0-.64-2.39l-.13-.07a1.75 1.75 0 0 1-.88-1.52v-.44a1.75 1.75 0 0 1 .88-1.52l.13-.08a1.75 1.75 0 0 0 .64-2.39l-.22-.38a1.75 1.75 0 0 0-2.39-.64l-.13.07a1.75 1.75 0 0 1-1.75 0l-.38-.22a1.75 1.75 0 0 1-.88-1.51V4.5a1.75 1.75 0 0 0-1.75-1.75z" />
  <circle cx="12" cy="12" r="2.75" />
</>)

export const Link2 = icon('link', <>
  <path d="M10.25 13.75a4 4 0 0 0 5.66 0l2.83-2.83a4 4 0 0 0-5.66-5.66l-.88.88" />
  <path d="M13.75 10.25a4 4 0 0 0-5.66 0l-2.83 2.83a4 4 0 0 0 5.66 5.66l.88-.88" />
</>)

export const SlidersHorizontal = icon('sliders', <>
  <circle cx="7" cy="7.25" r="2.5" />
  <path d="M9.5 7.25h10.75" />
  <circle cx="17" cy="16.75" r="2.5" />
  <path d="M3.75 16.75H14.5" />
</>)

export const HelpCircle = icon('help', <>
  <circle cx="12" cy="12" r="8.25" />
  <path d="M9.6 9.6a2.45 2.45 0 0 1 4.8.7c0 1.6-2.4 2.05-2.4 3.45" />
  <path d="M12 16.6h.01" strokeWidth={2} />
</>)

export const Trophy = icon('trophy', <>
  <path d="M7.75 4.25h8.5v4.5a4.25 4.25 0 0 1-8.5 0z" />
  <path d="M7.75 6H6a1.9 1.9 0 0 0 0 3.8h2.1M16.25 6H18a1.9 1.9 0 0 1 0 3.8h-2.1" />
  <path d="M10.75 13l-1.25 6.25M13.25 13l1.25 6.25M8 19.75h8" />
</>)

export const ArrowUp = icon('arrow-up', <path d="M12 19.25V4.75M6.25 10.5 12 4.75l5.75 5.75" />)
export const ArrowDown = icon('arrow-down', <path d="M12 4.75v14.5M6.25 13.5 12 19.25l5.75-5.75" />)
export const ArrowRight = icon('arrow-right', <path d="M4.75 12h14.5M13.5 6.25 19.25 12l-5.75 5.75" />)
export const ArrowLeft = icon('arrow-left', <path d="M19.25 12H4.75M10.5 6.25 4.75 12l5.75 5.75" />)
export const ArrowUpRight = icon('arrow-up-right', <path d="M7 17 17 7M8.75 7H17v8.25" />)
export const ChevronDown = icon('chevron-down', <path d="M7 9.75l5 5 5-5" />)
export const ChevronRight = icon('chevron-right', <path d="M9.75 7l5 5-5 5" />)
export const ChevronLeft = icon('chevron-left', <path d="M14.25 7l-5 5 5 5" />)
export const X = icon('close', <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />)
export const Plus = icon('plus', <path d="M12 5.25v13.5M5.25 12h13.5" />)
export const Check = icon('check', <path d="M5.25 12.5l4.25 4.25L18.75 7.5" />)
export const Search = icon('search', <>
  <circle cx="10.75" cy="10.75" r="6.5" />
  <path d="M15.5 15.5l4.25 4.25" />
</>)
export const Info = icon('info', <>
  <circle cx="12" cy="12" r="8.25" />
  <path d="M12 11v5.25" />
  <path d="M12 7.85h.01" strokeWidth={2} />
</>)
export const Loader2 = icon('loading', <path d="M20.25 12A8.25 8.25 0 1 1 12 3.75" />)
export const Play = icon('play', <path d="M8 5.85v12.3a1.25 1.25 0 0 0 1.9 1.07l9.85-6.15a1.25 1.25 0 0 0 0-2.13L9.9 4.79A1.25 1.25 0 0 0 8 5.85z" fill="currentColor" />)
export const Pause = icon('pause', <>
  <rect x="6.75" y="5.25" width="3.25" height="13.5" rx="1.1" fill="currentColor" />
  <rect x="14" y="5.25" width="3.25" height="13.5" rx="1.1" fill="currentColor" />
</>)
export const Square = icon('stop', <rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" />)
export const PanelLeft = icon('panel', <>
  <rect x="3.75" y="4.5" width="16.5" height="15" rx="3" />
  <path d="M9.5 4.5v15" />
</>)
export const Image = icon('image', <>
  <rect x="3.75" y="3.75" width="16.5" height="16.5" rx="3" />
  <circle cx="9" cy="9" r="1.75" />
  <path d="M20.1 15.1l-3.6-3.6a1.5 1.5 0 0 0-2.1 0L5.4 20.1" />
</>)
export const ImagePlus = icon('image-plus', <>
  <path d="M20.25 11.5V6.75a3 3 0 0 0-3-3H6.75a3 3 0 0 0-3 3v10.5a3 3 0 0 0 3 3h5.5" />
  <circle cx="9" cy="9" r="1.75" />
  <path d="M4 16.5l4-4a1.5 1.5 0 0 1 2.1 0l2.4 2.4" />
  <path d="M18 14.75v5.5M15.25 17.5h5.5" />
</>)
export const Video = icon('video', <>
  <rect x="3.25" y="6" width="12.5" height="12" rx="3" />
  <path d="M15.75 10.5l4-2.45a.65.65 0 0 1 1 .55v6.8a.65.65 0 0 1-1 .55l-4-2.45" />
</>)
export const Aperture = icon('aperture', <>
  <circle cx="12" cy="12" r="8.25" />
  <path d="M14.4 4.1 9.6 12.4M19.8 9.6h-9.5M17.6 17.8l-4.8-8.2M9.6 19.9l4.8-8.3M4.2 14.4h9.5M6.4 6.2l4.8 8.2" />
</>)
export const AudioLines = icon('audio-lines', <path d="M3.75 10.75v2.5M7.1 7.75v8.5M10.4 4.75v14.5M13.7 8.25v7.5M17 6.25v11.5M20.25 10.75v2.5" />)
export const Mic = icon('mic', <>
  <rect x="8.5" y="3.25" width="7" height="11.5" rx="3.5" />
  <path d="M5.75 11a6.25 6.25 0 0 0 12.5 0M12 17.25v3.5" />
</>)
export const BookOpen = icon('book', <>
  <path d="M12 6.75v13.5" />
  <path d="M3.75 5.25a1 1 0 0 1 1-1h3.5A3.75 3.75 0 0 1 12 8a3.75 3.75 0 0 1 3.75-3.75h3.5a1 1 0 0 1 1 1V17a1 1 0 0 1-1 1H15a3 3 0 0 0-3 2.25A3 3 0 0 0 9 18H4.75a1 1 0 0 1-1-1z" />
</>)
export const Volume2 = icon('volume', <>
  <path d="M11 5.4a.6.6 0 0 0-1-.45L6.5 8.25H4.75a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1H6.5L10 19.05a.6.6 0 0 0 1-.45z" />
  <path d="M15 9.5a3.5 3.5 0 0 1 0 5M17.75 6.75a7.25 7.25 0 0 1 0 10.5" />
</>)
export const UserPlus = icon('user-plus', <>
  <circle cx="10" cy="7.75" r="3.75" />
  <path d="M3.5 20.25a6.75 6.75 0 0 1 10.75-5.45" />
  <path d="M18.25 14.75v5.5M15.5 17.5H21" />
</>)
export const Clock3 = icon('clock', <>
  <circle cx="12" cy="12" r="8.25" />
  <path d="M12 7.75V12h3.75" />
</>)
export const Tag = icon('tag', <>
  <path d="M3.75 11.6V5.75a2 2 0 0 1 2-2h5.85a2 2 0 0 1 1.41.59l7.1 7.1a2 2 0 0 1 0 2.83l-5.84 5.84a2 2 0 0 1-2.83 0l-7.1-7.1a2 2 0 0 1-.59-1.41z" />
  <path d="M8.25 8.25h.01" strokeWidth={2} />
</>)
export const Languages = icon('language', <>
  <circle cx="12" cy="12" r="8.25" />
  <path d="M3.75 12h16.5M12 3.75a12.6 12.6 0 0 1 0 16.5 12.6 12.6 0 0 1 0-16.5z" />
</>)
export const CreditCard = icon('billing', <>
  <rect x="3.75" y="5.25" width="16.5" height="13.5" rx="3" />
  <path d="M3.75 9.75h16.5M7.5 14.75h3" />
</>)
export const KeyRound = icon('api-key', <>
  <circle cx="8.25" cy="15.75" r="3.75" />
  <path d="M10.9 13.1l8.35-8.35M16.25 7.75l2.25 2.25M14 10l1.75 1.75" />
</>)
export const LayoutDashboard = icon('dashboard', <>
  <rect x="3.75" y="3.75" width="7" height="8.5" rx="2" />
  <rect x="13.25" y="3.75" width="7" height="5" rx="2" />
  <rect x="13.25" y="11.25" width="7" height="9" rx="2" />
  <rect x="3.75" y="14.75" width="7" height="5.5" rx="2" />
</>)
export const LayoutGrid = icon('grid', <>
  <rect x="3.75" y="3.75" width="7" height="7" rx="2" />
  <rect x="13.25" y="3.75" width="7" height="7" rx="2" />
  <rect x="3.75" y="13.25" width="7" height="7" rx="2" />
  <rect x="13.25" y="13.25" width="7" height="7" rx="2" />
</>)
export const FolderCheck = icon('folder-check', <>
  <path d="M20.25 11V8.25a2 2 0 0 0-2-2H12.8l-1.2-1.38a2 2 0 0 0-1.45-.62h-3.4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" />
  <path d="M15.25 17.75l2 2 3.75-3.75" />
</>)
export const LogOut = icon('log-out', <>
  <path d="M9.5 20.25H6.75a3 3 0 0 1-3-3V6.75a3 3 0 0 1 3-3H9.5" />
  <path d="M15.5 16.25 19.75 12 15.5 7.75M19.75 12H9.5" />
</>)
export const Rocket = icon('rocket', <>
  <path d="M5.6 15.4c-1.4 1.2-1.85 4.6-1.85 4.6s3.4-.45 4.6-1.85a1.95 1.95 0 0 0-2.75-2.75z" />
  <path d="M12 15.25 8.75 12a15 15 0 0 1 1.9-3.6 10.5 10.5 0 0 1 9.6-4.65c0 2.6-.75 7.2-5.75 10.5A15 15 0 0 1 12 15.25z" />
  <path d="M8.75 12H5s.4-2.2 1.45-2.9c1.15-.75 3.55 0 3.55 0M12 15.25V19s2.2-.4 2.9-1.45c.75-1.15 0-3.55 0-3.55" />
</>)
export const ExternalLink = icon('external-link', <>
  <path d="M13.75 4.25h6v6M19.5 4.5l-8.25 8.25" />
  <path d="M18.25 14v3.25a3 3 0 0 1-3 3h-8.5a3 3 0 0 1-3-3v-8.5a3 3 0 0 1 3-3H10" />
</>)
export const Copy = icon('copy', <>
  <rect x="8.25" y="8.25" width="12" height="12" rx="2.75" />
  <path d="M15.75 8.25V6.5a2.75 2.75 0 0 0-2.75-2.75H6.5A2.75 2.75 0 0 0 3.75 6.5V13a2.75 2.75 0 0 0 2.75 2.75h1.75" />
</>)
export const FileAudio = icon('file-audio', <>
  <path d="M13.75 3.75H7.25a2.5 2.5 0 0 0-2.5 2.5v11.5a2.5 2.5 0 0 0 2.5 2.5h9.5a2.5 2.5 0 0 0 2.5-2.5V9.25z" />
  <path d="M13.75 3.75v5.5h5.5" />
  <path d="M9 13.25v2.5M12 11.75v5.5M15 13.25v2.5" />
</>)
export const Code2 = icon('code', <path d="M8 7.5 3.75 12 8 16.5M16 7.5l4.25 4.5L16 16.5M13.6 5.25l-3.2 13.5" />)

/**
 * Pictura's copper P mark, flat. The shared PicturaIcon paints with gradient ids that
 * collide when the desktop rail (display: none on phones) and the drawer both render,
 * which left the drawer's mark blank; this one uses plain fills and no ids.
 */
export function StudioLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <svg width={24} height={24} viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-studio-logo="">
        <rect width="64" height="64" rx="16" fill="var(--primary)" />
        <path d="M22 46V18h10c3.5 0 6.3 1.2 8.4 3.5 2.1 2.3 3.1 5.2 3.1 8.5s-1 6.2-3.1 8.5C38.3 40.8 35.5 42 32 42h-4"
          stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="44" cy="20" r="3" fill="#F5C46B" />
      </svg>
      <span className="font-sans text-lg font-bold tracking-tight text-foreground">Pictura</span>
    </span>
  )
}
