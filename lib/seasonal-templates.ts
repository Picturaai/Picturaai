/**
 * Pure data models, curated seasonal flyer/card/logo templates, flat palettes,
 * and deterministic layout helpers for Pictura Celebration Studio.
 * Zero shadows, zero gradients — crisp print-grade solid color craft.
 */

export type TemplateCategory = 'all' | 'christmas' | 'new-year' | 'loved-ones' | 'events' | 'logos'

export type CanvasFormatId = 'flyer' | 'square' | 'story' | 'banner'

export type FontStyleId = 'editorial' | 'modern' | 'classic' | 'poster'

export type MotifId =
  | 'wreath'
  | 'pine'
  | 'star'
  | 'snowflake'
  | 'heart'
  | 'champagne'
  | 'dove'
  | 'gift'
  | 'candle'
  | 'crest'
  | 'crown'
  | 'none'

export type LayoutEngineId =
  | 'arch-deco'
  | 'wreath-letterpress'
  | 'stamp-editorial'
  | 'swiss-poster'
  | 'keepsake-photo'
  | 'classic-invite'
  | 'logo-crest'
  | 'logo-modern'

export interface ColorPalette {
  id: string
  name: string
  bg: string
  surface: string
  ink: string
  muted: string
  accent: string
  accentAlt: string
  border: string
}

export interface CanvasFormat {
  id: CanvasFormatId
  label: string
  ratioLabel: string
  width: number
  height: number
}

export interface DesignFields {
  kicker: string
  headline: string
  recipient: string
  message: string
  details: string
  signature: string
  monogram: string
}

export interface SeasonalTemplate {
  id: string
  name: string
  category: Exclude<TemplateCategory, 'all'>
  kind: 'flyer' | 'card' | 'logo'
  layout: LayoutEngineId
  defaultFormat: CanvasFormatId
  paletteId: string
  fontStyle: FontStyleId
  motif: MotifId
  fields: DesignFields
}

export interface DesignState {
  templateId: string
  format: CanvasFormatId
  paletteId: string
  fontStyle: FontStyleId
  motif: MotifId
  fields: DesignFields
  photoDataUrl: string | null
  showCredit: boolean
}

export const CANVAS_FORMATS: Record<CanvasFormatId, CanvasFormat> = {
  flyer: { id: 'flyer', label: 'Flyer', ratioLabel: '4:5', width: 800, height: 1000 },
  square: { id: 'square', label: 'Square / Logo', ratioLabel: '1:1', width: 900, height: 900 },
  story: { id: 'story', label: 'Story', ratioLabel: '9:16', width: 720, height: 1280 },
  banner: { id: 'banner', label: 'Landscape', ratioLabel: '16:9', width: 1200, height: 675 },
}

export const FONT_STYLES: Record<
  FontStyleId,
  { id: FontStyleId; label: string; displayFamily: string; bodyFamily: string; monoFamily: string }
> = {
  editorial: {
    id: 'editorial',
    label: 'Editorial Serif',
    displayFamily: "Georgia, 'Times New Roman', serif",
    bodyFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
    monoFamily: "'Space Mono', ui-monospace, monospace",
  },
  modern: {
    id: 'modern',
    label: 'Modern Sans',
    displayFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
    bodyFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
    monoFamily: "'Space Mono', ui-monospace, monospace",
  },
  classic: {
    id: 'classic',
    label: 'Classic Letterpress',
    displayFamily: "'Palatino Linotype', Georgia, serif",
    bodyFamily: "Georgia, 'Times New Roman', serif",
    monoFamily: "'Space Mono', ui-monospace, monospace",
  },
  poster: {
    id: 'poster',
    label: 'Bold Poster',
    displayFamily: "'DM Sans', 'Arial Black', system-ui, sans-serif",
    bodyFamily: "'DM Sans', system-ui, sans-serif",
    monoFamily: "'Space Mono', ui-monospace, monospace",
  },
}

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'evergreen-cream',
    name: 'Evergreen & Cream',
    bg: '#14362B',
    surface: '#1C4739',
    ink: '#FAF4E8',
    muted: '#C8D6CD',
    accent: '#D4A048',
    accentAlt: '#C9443A',
    border: '#2E6250',
  },
  {
    id: 'pictura-hearth',
    name: 'Warm Terracotta',
    bg: '#FAF5EE',
    surface: '#F2E8DC',
    ink: '#2A1E18',
    muted: '#6D584B',
    accent: '#C46838',
    accentAlt: '#1E4638',
    border: '#DECBB8',
  },
  {
    id: 'midnight-champagne',
    name: 'Midnight Gala',
    bg: '#131A29',
    surface: '#1C263B',
    ink: '#FBF7EE',
    muted: '#B5C0D4',
    accent: '#E2B866',
    accentAlt: '#D97B59',
    border: '#2F3E5C',
  },
  {
    id: 'crimson-linen',
    name: 'Crimson & Linen',
    bg: '#7A1C24',
    surface: '#92242E',
    ink: '#FDF7F2',
    muted: '#ECCAC5',
    accent: '#E8BC6B',
    accentAlt: '#214A3B',
    border: '#A83842',
  },
  {
    id: 'winter-nordic',
    name: 'Nordic Snow',
    bg: '#F4F7FA',
    surface: '#E4EDF5',
    ink: '#1A2D42',
    muted: '#536A82',
    accent: '#2B5B84',
    accentAlt: '#C65341',
    border: '#C6D7E6',
  },
  {
    id: 'burgundy-blush',
    name: 'Velvet Rose',
    bg: '#FAF1EE',
    surface: '#F3E1DC',
    ink: '#4A1824',
    muted: '#824B57',
    accent: '#9E2A3F',
    accentAlt: '#C7923E',
    border: '#E1C5BE',
  },
  {
    id: 'heritage-festive',
    name: 'Heritage Gold',
    bg: '#191716',
    surface: '#262220',
    ink: '#FAF4E8',
    muted: '#C9BEB0',
    accent: '#DC9F2E',
    accentAlt: '#247A4B',
    border: '#3D3632',
  },
  {
    id: 'cobalt-lights',
    name: 'Cobalt & Ivory',
    bg: '#162F59',
    surface: '#1F3F75',
    ink: '#FAFBFE',
    muted: '#BACBE6',
    accent: '#E6C275',
    accentAlt: '#84B0E3',
    border: '#325694',
  },
]

export const TEMPLATE_CATEGORIES: { id: TemplateCategory; label: string }[] = [
  { id: 'all', label: 'All Designs' },
  { id: 'christmas', label: 'Christmas' },
  { id: 'loved-ones', label: 'For Loved Ones' },
  { id: 'new-year', label: 'New Year' },
  { id: 'events', label: 'Events & Parties' },
  { id: 'logos', label: 'Logos & Crests' },
]

export const MOTIF_OPTIONS: { id: MotifId; label: string }[] = [
  { id: 'wreath', label: 'Holiday Wreath' },
  { id: 'pine', label: 'Evergreen Pine' },
  { id: 'star', label: 'North Star' },
  { id: 'snowflake', label: 'Snowflake' },
  { id: 'heart', label: 'Heart & Ribbon' },
  { id: 'champagne', label: 'Champagne Toast' },
  { id: 'dove', label: 'Peace Dove' },
  { id: 'gift', label: 'Gift Box' },
  { id: 'candle', label: 'Festive Candles' },
  { id: 'crest', label: 'Shield Crest' },
  { id: 'crown', label: 'Heritage Crown' },
  { id: 'none', label: 'Typography Only' },
]

export const SEASONAL_TEMPLATES: SeasonalTemplate[] = [
  // --- CHRISTMAS ---
  {
    id: 'merry-evergreen-wreath',
    name: 'Evergreen Wreath Card',
    category: 'christmas',
    kind: 'card',
    layout: 'wreath-letterpress',
    defaultFormat: 'flyer',
    paletteId: 'evergreen-cream',
    fontStyle: 'editorial',
    motif: 'wreath',
    fields: {
      kicker: 'SEASON’S GREETINGS · 2026',
      headline: 'Merry Christmas',
      recipient: 'To Someone Truly Special',
      message: 'May your home be filled with warmth, laughter, quiet joy, and moments you will treasure all year long.',
      details: 'DECEMBER 25, 2026 · PEACE & JOY',
      signature: 'With love, The Martins Family',
      monogram: 'M',
    },
  },
  {
    id: 'christmas-eve-candlelight',
    name: 'Candlelight Carol Flyer',
    category: 'christmas',
    kind: 'flyer',
    layout: 'arch-deco',
    defaultFormat: 'flyer',
    paletteId: 'crimson-linen',
    fontStyle: 'classic',
    motif: 'candle',
    fields: {
      kicker: 'A FESTIVE EVENING SERVICE',
      headline: 'Christmas Eve Carols',
      recipient: 'Everyone Is Warmly Welcome',
      message: 'Gather with friends and neighbors for live choir harmonies, candle lighting, and warm spiced cider.',
      details: 'DEC 24 · 6:30 PM · ST. LUKE HALL',
      signature: 'Hosted by Grace Community',
      monogram: '26',
    },
  },
  {
    id: 'nordic-winter-wishes',
    name: 'Nordic Snowflake Wishes',
    category: 'christmas',
    kind: 'card',
    layout: 'stamp-editorial',
    defaultFormat: 'flyer',
    paletteId: 'winter-nordic',
    fontStyle: 'editorial',
    motif: 'snowflake',
    fields: {
      kicker: 'WINTER POST · DEC 2026',
      headline: 'Warm Winter Wishes',
      recipient: 'For Dear Friends Near & Far',
      message: 'Sending calm snow-lit nights, cozy mornings, and bright memories across every mile between us.',
      details: 'HOLIDAY EDITION · NO. 25',
      signature: 'Warmly always, Clara & Sam',
      monogram: 'CS',
    },
  },

  // --- FOR LOVED ONES ---
  {
    id: 'love-holiday-keepsake',
    name: 'My Favorite Gift Keepsake',
    category: 'loved-ones',
    kind: 'card',
    layout: 'keepsake-photo',
    defaultFormat: 'flyer',
    paletteId: 'burgundy-blush',
    fontStyle: 'editorial',
    motif: 'heart',
    fields: {
      kicker: 'DECEMBER LOVE NOTE',
      headline: 'You Are My Favorite Gift',
      recipient: 'Dearest Amara',
      message: 'Every celebration feels brighter with you by my side. Thank you for making this year unforgettable.',
      details: 'CHRISTMAS 2026 · FOREVER YOURS',
      signature: 'All my love, David',
      monogram: 'A&D',
    },
  },
  {
    id: 'family-gratitude-postcard',
    name: 'Warm Family Gratitude',
    category: 'loved-ones',
    kind: 'card',
    layout: 'stamp-editorial',
    defaultFormat: 'square',
    paletteId: 'pictura-hearth',
    fontStyle: 'modern',
    motif: 'dove',
    fields: {
      kicker: 'GRATEFUL FOR YOU',
      headline: 'Home Is Wherever You Are',
      recipient: 'To Mom & Dad',
      message: 'Thank you for every warm meal, gentle word, and steady prayer. Wishing you deep peace this season.',
      details: 'WINTER 2026 · WITH GRATITUDE',
      signature: 'Love always, Your Kids',
      monogram: 'HOME',
    },
  },
  {
    id: 'best-friend-holiday-cheers',
    name: 'Best Friend Holiday Note',
    category: 'loved-ones',
    kind: 'card',
    layout: 'wreath-letterpress',
    defaultFormat: 'square',
    paletteId: 'pictura-hearth',
    fontStyle: 'editorial',
    motif: 'gift',
    fields: {
      kicker: 'HOLIDAY CHEERS · 2026',
      headline: 'So Grateful For You',
      recipient: 'To My Best Friend',
      message: 'Here is to late-night laughs, honest talks, and another year of cheering each other on.',
      details: 'SEASON OF JOY · DEC 2026',
      signature: 'Always in your corner, Maya',
      monogram: 'BFF',
    },
  },

  // --- NEW YEAR ---
  {
    id: 'new-year-2027-gala',
    name: '2027 Midnight Gala Flyer',
    category: 'new-year',
    kind: 'flyer',
    layout: 'arch-deco',
    defaultFormat: 'flyer',
    paletteId: 'midnight-champagne',
    fontStyle: 'editorial',
    motif: 'champagne',
    fields: {
      kicker: 'NEW YEAR’S EVE CELEBRATION',
      headline: 'Welcome 2027',
      recipient: 'Black Tie & Festive Attire',
      message: 'Raise a glass under the midnight sky with live jazz, curated dining, and a joyful countdown.',
      details: 'DEC 31 · 9:00 PM · THE TERRACE',
      signature: 'RSVP by Dec 26 · Limited Seats',
      monogram: '2027',
    },
  },
  {
    id: 'swiss-countdown-poster',
    name: 'Swiss 2027 Countdown',
    category: 'new-year',
    kind: 'flyer',
    layout: 'swiss-poster',
    defaultFormat: 'flyer',
    paletteId: 'heritage-festive',
    fontStyle: 'poster',
    motif: 'star',
    fields: {
      kicker: 'DECEMBER 31 · LIVE COUNTDOWN',
      headline: 'Happy New Year 2027',
      recipient: 'New Beginnings · Bright Days',
      message: 'Step into a fresh chapter filled with bold dreams, good health, and meaningful milestones.',
      details: '00:00 · MUSIC · TOAST · CELEBRATION',
      signature: 'Cheers from Imoogle Studio',
      monogram: '27',
    },
  },
  {
    id: 'new-year-blessing-story',
    name: 'New Year Story Greeting',
    category: 'new-year',
    kind: 'card',
    layout: 'wreath-letterpress',
    defaultFormat: 'story',
    paletteId: 'midnight-champagne',
    fontStyle: 'classic',
    motif: 'star',
    fields: {
      kicker: 'A FRESH CHAPTER BEGINS',
      headline: 'Cheers to 2027',
      recipient: 'To Everyone I Love',
      message: 'May the new year reward your kindness, protect your peace, and bring new reasons to smile every week.',
      details: 'JANUARY 1, 2027',
      signature: 'Warm wishes, Daniel',
      monogram: '2027',
    },
  },

  // --- EVENTS & PARTIES ---
  {
    id: 'festive-dinner-invite',
    name: 'Holiday Dinner Invitation',
    category: 'events',
    kind: 'flyer',
    layout: 'classic-invite',
    defaultFormat: 'flyer',
    paletteId: 'evergreen-cream',
    fontStyle: 'classic',
    motif: 'pine',
    fields: {
      kicker: 'YOU ARE CORDIALLY INVITED',
      headline: 'Holiday Feast & Toast',
      recipient: 'An Intimate Family Dinner',
      message: 'Join us around the table for roasted classics, homemade dessert, and stories by the fireplace.',
      details: 'SAT DEC 20 · 7:00 PM · 42 OAK LANE',
      signature: 'Kindly RSVP to Elena',
      monogram: 'FEAST',
    },
  },
  {
    id: 'winter-market-flyer',
    name: 'Holiday Gift Market Flyer',
    category: 'events',
    kind: 'flyer',
    layout: 'swiss-poster',
    defaultFormat: 'flyer',
    paletteId: 'pictura-hearth',
    fontStyle: 'poster',
    motif: 'gift',
    fields: {
      kicker: 'LOCAL MAKERS · FREE ENTRY',
      headline: 'Winter Craft & Gift Fair',
      recipient: 'Artisan Goods · Warm Cocoa',
      message: 'Discover handmade ceramics, scented candles, holiday bakes, and custom gifts from 40+ local creators.',
      details: 'DEC 14–15 · 10 AM–6 PM · COURTYARD',
      signature: 'Brought to you by Hearth Collective',
      monogram: 'FAIR',
    },
  },
  {
    id: 'festival-of-lights-card',
    name: 'Festival of Lights Card',
    category: 'events',
    kind: 'card',
    layout: 'arch-deco',
    defaultFormat: 'flyer',
    paletteId: 'cobalt-lights',
    fontStyle: 'editorial',
    motif: 'candle',
    fields: {
      kicker: 'EIGHT NIGHTS OF LIGHT',
      headline: 'Joy & Bright Lights',
      recipient: 'Peace To Your Household',
      message: 'Wishing you and your loved ones warmth, gratitude, and bright light through every night of the season.',
      details: 'WINTER CELEBRATION · 2026',
      signature: 'Warmest wishes, The Cohen Family',
      monogram: 'LIGHT',
    },
  },
  {
    id: 'heritage-kwanzaa-flyer',
    name: 'Unity & Heritage Celebration',
    category: 'events',
    kind: 'flyer',
    layout: 'classic-invite',
    defaultFormat: 'flyer',
    paletteId: 'heritage-festive',
    fontStyle: 'modern',
    motif: 'candle',
    fields: {
      kicker: 'COMMUNITY · CULTURE · UNITY',
      headline: 'Joyous Season of Unity',
      recipient: 'Music, Storytelling & Feast',
      message: 'Celebrate family, creativity, and shared purpose with drumming, spoken word, and community dining.',
      details: 'DEC 26 · 5:00 PM · HERITAGE HALL',
      signature: 'Open to Families & Friends',
      monogram: 'UMOJA',
    },
  },

  // --- LOGOS & CRESTS ---
  {
    id: 'family-holiday-crest-logo',
    name: 'Family Holiday Crest Logo',
    category: 'logos',
    kind: 'logo',
    layout: 'logo-crest',
    defaultFormat: 'square',
    paletteId: 'evergreen-cream',
    fontStyle: 'editorial',
    motif: 'wreath',
    fields: {
      kicker: 'ESTABLISHED 2026',
      headline: 'The Adeyemi Family',
      recipient: 'Holiday Edition Crest',
      message: 'Love, Warmth & Tradition',
      details: 'EST. 2026 · WINTER SEAL',
      signature: 'Family Monogram',
      monogram: 'AF',
    },
  },
  {
    id: 'couple-monogram-seal',
    name: 'Couple Monogram Seal',
    category: 'logos',
    kind: 'logo',
    layout: 'logo-crest',
    defaultFormat: 'square',
    paletteId: 'burgundy-blush',
    fontStyle: 'classic',
    motif: 'heart',
    fields: {
      kicker: 'WINTER CELEBRATION',
      headline: 'Amara & David',
      recipient: 'Custom Keepsake Emblem',
      message: 'December 2026',
      details: 'FOREVER & ALWAYS · 2026',
      signature: 'Monogram Seal',
      monogram: 'A&D',
    },
  },
  {
    id: 'hearth-pine-brand-logo',
    name: 'Hearth & Pine Brand Logo',
    category: 'logos',
    kind: 'logo',
    layout: 'logo-modern',
    defaultFormat: 'square',
    paletteId: 'pictura-hearth',
    fontStyle: 'editorial',
    motif: 'pine',
    fields: {
      kicker: 'ARTISAN BAKERY & GIFTS',
      headline: 'Hearth & Pine',
      recipient: 'Handcrafted Holiday Goods',
      message: 'Small-Batch Seasonal Roasts & Bakes',
      details: 'EST. 2026 · LAGOS & LONDON',
      signature: 'Brand Mark',
      monogram: 'HP',
    },
  },
  {
    id: 'north-star-studio-logo',
    name: 'North Star Studio Logo',
    category: 'logos',
    kind: 'logo',
    layout: 'logo-modern',
    defaultFormat: 'square',
    paletteId: 'midnight-champagne',
    fontStyle: 'modern',
    motif: 'star',
    fields: {
      kicker: 'CREATIVE STUDIO',
      headline: 'Northstar Co.',
      recipient: 'Design & Architecture',
      message: 'Precision Craft Since 2026',
      details: 'BRAND IDENTITY · STUDIO MARK',
      signature: 'Northstar',
      monogram: 'NS',
    },
  },
  {
    id: 'royal-gala-emblem-logo',
    name: 'Royal Gala Crest Logo',
    category: 'logos',
    kind: 'logo',
    layout: 'logo-crest',
    defaultFormat: 'square',
    paletteId: 'crimson-linen',
    fontStyle: 'classic',
    motif: 'crown',
    fields: {
      kicker: 'ANNUAL WINTER BALL',
      headline: 'Noel Grand Gala',
      recipient: 'Official Event Emblem',
      message: 'Celebration of Music & Giving',
      details: 'EDITION XII · DEC 2026',
      signature: 'Gala Committee',
      monogram: 'NG',
    },
  },
  {
    id: 'nordic-atelier-logo',
    name: 'Winter Atelier Logo',
    category: 'logos',
    kind: 'logo',
    layout: 'logo-modern',
    defaultFormat: 'square',
    paletteId: 'winter-nordic',
    fontStyle: 'poster',
    motif: 'snowflake',
    fields: {
      kicker: 'SEASONAL COLLECTION',
      headline: 'Solstice Atelier',
      recipient: 'Home · Fragrance · Linen',
      message: 'Timeless Winter Essentials',
      details: 'PURE CRAFT · EST. 2026',
      signature: 'Solstice',
      monogram: 'SA',
    },
  },
]

export const MESSAGE_PRESETS: { label: string; recipient: string; message: string }[] = [
  {
    label: 'For Partner',
    recipient: 'To My Favorite Person',
    message: 'Thank you for filling my year with warmth, laughter, and love. Every season is better with you.',
  },
  {
    label: 'For Family',
    recipient: 'To Our Wonderful Family',
    message: 'Wishing you a home full of peace, delicious meals, joyful stories, and blessings in the new year.',
  },
  {
    label: 'For Best Friend',
    recipient: 'To My Dearest Friend',
    message: 'So grateful for your kindness and endless support this year. Wishing you bright days ahead!',
  },
  {
    label: 'Party Invite',
    recipient: 'You Are Warmly Invited',
    message: 'Come celebrate with music, festive bites, and great company as we toast to an unforgettable year.',
  },
  {
    label: 'Clients & Team',
    recipient: 'Thank You For A Great Year',
    message: 'We deeply appreciate your trust and partnership. Wishing you joy, rest, and success in 2027.',
  },
]

export function getPaletteById(id: string): ColorPalette {
  return COLOR_PALETTES.find((p) => p.id === id) ?? COLOR_PALETTES[0]
}

export function getTemplateById(id: string | null | undefined): SeasonalTemplate {
  if (!id) return SEASONAL_TEMPLATES[0]
  return SEASONAL_TEMPLATES.find((t) => t.id === id) ?? SEASONAL_TEMPLATES[0]
}

export function buildDesignStateFromTemplate(template: SeasonalTemplate): DesignState {
  return {
    templateId: template.id,
    format: template.defaultFormat,
    paletteId: template.paletteId,
    fontStyle: template.fontStyle,
    motif: template.motif,
    fields: { ...template.fields },
    photoDataUrl: null,
    showCredit: false,
  }
}

export function filterTemplates(
  templates: readonly SeasonalTemplate[],
  category: TemplateCategory,
  searchQuery: string
): SeasonalTemplate[] {
  const normalized = searchQuery.trim().toLowerCase()
  return templates.filter((t) => {
    const matchesCategory = category === 'all' || t.category === category
    if (!matchesCategory) return false
    if (!normalized) return true
    const haystack = `${t.name} ${t.category} ${t.kind} ${t.fields.headline} ${t.fields.kicker}`.toLowerCase()
    return haystack.includes(normalized)
  })
}

/**
 * Deterministic word wrapper for crisp SVG <tspan> lines so user-edited
 * headlines and messages never clip outside their print frame.
 */
export function wrapCanvasLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned || maxCharsPerLine < 4 || maxLines < 1) return []

  const words = cleaned.split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    if (!current) {
      current = word.length > maxCharsPerLine ? word.slice(0, maxCharsPerLine) : word
      continue
    }
    if (current.length + 1 + word.length <= maxCharsPerLine) {
      current = `${current} ${word}`
    } else {
      lines.push(current)
      if (lines.length >= maxLines) {
        current = ''
        break
      }
      current = word.length > maxCharsPerLine ? word.slice(0, maxCharsPerLine) : word
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current)
  }

  // Add ellipsis on the last line if source words overflowed maxLines
  const consumedWords = lines.join(' ').split(' ').filter(Boolean).length
  if (consumedWords < words.length && lines.length === maxLines) {
    const last = lines[maxLines - 1]
    lines[maxLines - 1] =
      last.length >= maxCharsPerLine ? `${last.slice(0, Math.max(1, maxCharsPerLine - 1))}…` : `${last}…`
  }

  return lines
}

export function formatMonogram(raw: string, fallbackHeadline: string): string {
  const cleaned = raw.trim().toUpperCase().slice(0, 5)
  if (cleaned) return cleaned
  const initials = fallbackHeadline
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
  return initials || 'P'
}

export function getExportFilename(headline: string, format: CanvasFormatId, ext: 'png' | 'svg'): string {
  const slug = headline
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `pictura-${slug || 'celebration'}-${format}.${ext}`
}
