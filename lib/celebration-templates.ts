export type CelebrationCategory =
  | 'all'
  | 'christmas'
  | 'new-year'
  | 'eid'
  | 'birthday'
  | 'love'
  | 'festive-nigeria'
  | 'logos'

export type CelebrationFormat = 'flyer' | 'card' | 'story' | 'logo'

export type CelebrationFrameStyle =
  | 'arch'
  | 'double-border'
  | 'stamp'
  | 'bauhaus'
  | 'crest'
  | 'adire-geometric'
  | 'minimal-editorial'

export type CelebrationMotif =
  | 'botanical-wreath'
  | 'crescent-lantern'
  | 'sunburst-compass'
  | 'wax-seal'
  | 'evergreen-pine'
  | 'laurel-crest'
  | 'monogram-ring'
  | 'diamond-shield'
  | 'wheat-sheaf'
  | 'geometric-confetti'

export type CelebrationFontPair = 'editorial' | 'modern' | 'classic'

export type CelebrationAlignment = 'center' | 'left'

export interface CelebrationPalette {
  id: string
  name: string
  bg: string
  surface: string
  ink: string
  mutedInk: string
  accent: string
  accentInk: string
  border: string
}

export interface CelebrationDesignState {
  templateId: string
  category: Exclude<CelebrationCategory, 'all'>
  format: CelebrationFormat
  paletteId: string
  frameStyle: CelebrationFrameStyle
  motif: CelebrationMotif
  fontPair: CelebrationFontPair
  alignment: CelebrationAlignment
  showOrnament: boolean
  showBorder: boolean
  kicker: string
  headline: string
  recipient: string
  message: string
  eventDetails: string
  sender: string
  monogram: string
  badgeText: string
}

export interface CelebrationTemplate {
  id: string
  title: string
  subtitle: string
  category: Exclude<CelebrationCategory, 'all'>
  defaults: Omit<CelebrationDesignState, 'templateId' | 'category'>
}

export const CELEBRATION_CATEGORIES: Array<{ id: CelebrationCategory; label: string }> = [
  { id: 'all', label: 'All Styles' },
  { id: 'christmas', label: 'Holiday & Christmas' },
  { id: 'new-year', label: 'New Year' },
  { id: 'eid', label: 'Eid & Ramadan' },
  { id: 'birthday', label: 'Birthdays' },
  { id: 'love', label: 'Love & Weddings' },
  { id: 'festive-nigeria', label: 'Detty Dec & Owambe' },
  { id: 'logos', label: 'Logos & Monograms' },
]

export const CELEBRATION_FORMATS: Array<{
  id: CelebrationFormat
  label: string
  ratioLabel: string
  width: number
  height: number
}> = [
  { id: 'flyer', label: 'Flyer', ratioLabel: '4:5', width: 800, height: 1000 },
  { id: 'card', label: 'Card', ratioLabel: '1:1', width: 900, height: 900 },
  { id: 'story', label: 'Story Invite', ratioLabel: '9:16', width: 720, height: 1280 },
  { id: 'logo', label: 'Logo Mark', ratioLabel: '1:1', width: 900, height: 900 },
]

export const CELEBRATION_PALETTES: CelebrationPalette[] = [
  {
    id: 'terracotta-cream',
    name: 'Pictura Cream',
    bg: '#FAF8F5',
    surface: '#F2EAE0',
    ink: '#1B1613',
    mutedInk: '#6A5B50',
    accent: '#C87941',
    accentInk: '#FAF8F5',
    border: '#DFD2C2',
  },
  {
    id: 'forest-ivory',
    name: 'Evergreen Pine',
    bg: '#143328',
    surface: '#1C4436',
    ink: '#FAF6EE',
    mutedInk: '#C4D3CB',
    accent: '#D9A441',
    accentInk: '#143328',
    border: '#2D5E4C',
  },
  {
    id: 'burgundy-sand',
    name: 'Royal Claret',
    bg: '#5A1E2B',
    surface: '#6D2636',
    ink: '#FAF4EB',
    mutedInk: '#E1C5CB',
    accent: '#E2B46D',
    accentInk: '#3D121C',
    border: '#853B4B',
  },
  {
    id: 'espresso-champagne',
    name: 'Midnight Espresso',
    bg: '#1B1613',
    surface: '#261F1B',
    ink: '#FAF7F2',
    mutedInk: '#C7BCB2',
    accent: '#D8A85B',
    accentInk: '#1B1613',
    border: '#3D322B',
  },
  {
    id: 'ivory-gold',
    name: 'Warm Linen',
    bg: '#FCF9F2',
    surface: '#F4EDE0',
    ink: '#221B16',
    mutedInk: '#6E6155',
    accent: '#B57C2A',
    accentInk: '#FCF9F2',
    border: '#E4D8C1',
  },
  {
    id: 'navy-cream',
    name: 'Starlight Navy',
    bg: '#14213D',
    surface: '#1C2E52',
    ink: '#F9F6F0',
    mutedInk: '#BAC6DC',
    accent: '#DDA15E',
    accentInk: '#14213D',
    border: '#2F4673',
  },
  {
    id: 'olive-linen',
    name: 'Botanical Olive',
    bg: '#2D3B2E',
    surface: '#384A39',
    ink: '#F8F5EE',
    mutedInk: '#CBD4C8',
    accent: '#D69F58',
    accentInk: '#1F2A20',
    border: '#4E634F',
  },
  {
    id: 'clay-espresso',
    name: 'Warm Terracotta',
    bg: '#C87941',
    surface: '#B96B35',
    ink: '#FAF8F5',
    mutedInk: '#F5E4D6',
    accent: '#1B1613',
    accentInk: '#FAF8F5',
    border: '#DC9A6A',
  },
]

export const CELEBRATION_TEMPLATES: CelebrationTemplate[] = [
  {
    id: 'christmas-botanical-arch',
    title: 'Noel Botanical Arch',
    subtitle: 'Architectural arch holiday flyer',
    category: 'christmas',
    defaults: {
      format: 'flyer',
      paletteId: 'forest-ivory',
      frameStyle: 'arch',
      motif: 'evergreen-pine',
      fontPair: 'editorial',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'SEASON OF JOY',
      headline: 'Merry Christmas',
      recipient: 'To Our Beloved Family & Friends',
      message: 'May your home be filled with warmth, laughter, quiet peace, and every good blessing this festive season.',
      eventDetails: 'DECEMBER 25 • WARMEST WISHES ALWAYS',
      sender: 'With Love, The Adeyemi Family',
      monogram: 'AF',
      badgeText: 'NOEL 2026',
    },
  },
  {
    id: 'christmas-warm-postcard',
    title: 'Fireside Holiday Card',
    subtitle: 'Postcard greeting for loved ones',
    category: 'christmas',
    defaults: {
      format: 'card',
      paletteId: 'terracotta-cream',
      frameStyle: 'stamp',
      motif: 'botanical-wreath',
      fontPair: 'editorial',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'HOLIDAY GREETINGS',
      headline: 'Peace, Love & Warmth',
      recipient: 'Dearest Amara',
      message: 'Grateful for every moment we shared this year. Wishing you slow mornings, bright days, and endless joy.',
      eventDetails: 'WINTER EDITION • SENT WITH CARE',
      sender: 'Forever Yours, Daniel',
      monogram: 'AD',
      badgeText: 'SPECIAL NOTE',
    },
  },
  {
    id: 'christmas-carol-flyer',
    title: 'Candlelight Carol Gala',
    subtitle: 'Church & community festive poster',
    category: 'christmas',
    defaults: {
      format: 'flyer',
      paletteId: 'burgundy-sand',
      frameStyle: 'double-border',
      motif: 'wheat-sheaf',
      fontPair: 'classic',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'ANNUAL FESTIVE GATHERING',
      headline: 'Nine Lessons & Carols',
      recipient: 'An Evening of Choir, Strings & Fellowship',
      message: 'Join us with your loved ones for timeless hymns, warm refreshments, and community celebration.',
      eventDetails: 'SUN, DEC 20 • 5:00 PM • GRACE HALL, VICTORIA ISLAND',
      sender: 'Hosted by Harmony Collective',
      monogram: 'HC',
      badgeText: 'FREE ENTRY',
    },
  },
  {
    id: 'new-year-gala-2027',
    title: 'Cheers to 2027 Poster',
    subtitle: 'Swiss-editorial New Year flyer',
    category: 'new-year',
    defaults: {
      format: 'flyer',
      paletteId: 'espresso-champagne',
      frameStyle: 'minimal-editorial',
      motif: 'sunburst-compass',
      fontPair: 'modern',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'WELCOME TO A BRIGHTER CHAPTER',
      headline: 'Happy New Year 2027',
      recipient: 'To Everyone Who Made Our Year Shine',
      message: 'Here is to bold dreams, good health, open doors, and unforgettable memories in the year ahead.',
      eventDetails: 'JANUARY 1, 2027 • NEW BEGINNINGS',
      sender: 'Cheers from Tunde & Co.',
      monogram: '27',
      badgeText: 'EST. 2027',
    },
  },
  {
    id: 'new-year-story-invite',
    title: 'Countdown Soiree Story',
    subtitle: '9:16 mobile invitation flyer',
    category: 'new-year',
    defaults: {
      format: 'story',
      paletteId: 'navy-cream',
      frameStyle: 'arch',
      motif: 'geometric-confetti',
      fontPair: 'editorial',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'NEW YEAR EVE DINNER',
      headline: 'The Midnight Table',
      recipient: 'You Are Warmly Invited',
      message: 'Dress in black, cream, or gold for rooftop dining, acoustic music, and a toast at twelve.',
      eventDetails: 'DEC 31 • 8:30 PM • IKOYI TERRACE',
      sender: 'RSVP by Dec 27 • Chidi & Maya',
      monogram: 'CM',
      badgeText: 'BLACK & GOLD',
    },
  },
  {
    id: 'new-year-blessing-card',
    title: 'New Year Wishes Card',
    subtitle: 'Minimalist linen greeting card',
    category: 'new-year',
    defaults: {
      format: 'card',
      paletteId: 'ivory-gold',
      frameStyle: 'double-border',
      motif: 'sunburst-compass',
      fontPair: 'classic',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'WARM NEW YEAR BLESSINGS',
      headline: 'Wishing You Abundance',
      recipient: 'Dear Mom & Dad',
      message: 'Thank you for being our anchor all year long. May 2027 reward your kindness tenfold.',
      eventDetails: 'WITH ALL OUR GRATITUDE',
      sender: 'Love Always, Zara',
      monogram: 'ZR',
      badgeText: '2027',
    },
  },
  {
    id: 'eid-mubarak-crescent',
    title: 'Eid Mubarak Arch',
    subtitle: 'Crescent & geometric arch card',
    category: 'eid',
    defaults: {
      format: 'card',
      paletteId: 'forest-ivory',
      frameStyle: 'arch',
      motif: 'crescent-lantern',
      fontPair: 'editorial',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'EID AL-FITR GREETINGS',
      headline: 'Eid Mubarak',
      recipient: 'To You & Your Loved Ones',
      message: 'May this blessed day bring peace to your heart, light to your home, and barakah in all that you do.',
      eventDetails: 'TAQABBALALLAHU MINNA WA MINKUM',
      sender: 'From The Ibrahim Family',
      monogram: 'IF',
      badgeText: 'BLESSED EID',
    },
  },
  {
    id: 'ramadan-iftar-flyer',
    title: 'Lantern Iftar Invite',
    subtitle: 'Warm evening dinner flyer',
    category: 'eid',
    defaults: {
      format: 'flyer',
      paletteId: 'navy-cream',
      frameStyle: 'double-border',
      motif: 'crescent-lantern',
      fontPair: 'classic',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'RAMADAN KAREEM',
      headline: 'Community Iftar Dinner',
      recipient: 'Breaking Fast Together in Gratitude',
      message: 'Bring family and neighbors for dates, warm dishes, prayer, and joyful conversation at sunset.',
      eventDetails: 'SATURDAY • 6:30 PM • MAITAMA COURTYARD',
      sender: 'Hosted by Nur Foundation',
      monogram: 'NF',
      badgeText: 'ALL WELCOME',
    },
  },
  {
    id: 'birthday-editorial-tribute',
    title: 'Golden Birthday Tribute',
    subtitle: 'Editorial card for someone special',
    category: 'birthday',
    defaults: {
      format: 'flyer',
      paletteId: 'terracotta-cream',
      frameStyle: 'arch',
      motif: 'botanical-wreath',
      fontPair: 'editorial',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'CELEBRATING A RARE GEM',
      headline: 'Happy Birthday, Simi',
      recipient: 'Cheers to a Beautiful New Chapter',
      message: 'You bring light into every room you enter. Wishing you soft days, huge milestones, and deep happiness.',
      eventDetails: 'CHAPTER 28 • CELEBRATED WITH LOVE',
      sender: 'From Your Favorite Crew',
      monogram: 'SM',
      badgeText: 'DEC 14',
    },
  },
  {
    id: 'birthday-bauhaus-flyer',
    title: 'Birthday Soiree Poster',
    subtitle: 'Bold geometric party flyer',
    category: 'birthday',
    defaults: {
      format: 'flyer',
      paletteId: 'clay-espresso',
      frameStyle: 'bauhaus',
      motif: 'geometric-confetti',
      fontPair: 'modern',
      alignment: 'left',
      showOrnament: true,
      showBorder: true,
      kicker: 'YOU ARE INVITED',
      headline: 'Kola Turns Thirty',
      recipient: 'Dinner, Vinyl & Late-Night Toasts',
      message: 'Come celebrate three decades of friendship, music, and good food. Dress sharp and bring great energy.',
      eventDetails: 'FRI, DEC 18 • 7:00 PM • LEKKI PHASE 1',
      sender: 'RSVP • +234 800 000 0000',
      monogram: '30',
      badgeText: 'DIRTY THIRTY',
    },
  },
  {
    id: 'wedding-save-the-date',
    title: 'Botanical Wedding Invite',
    subtitle: 'Heirloom ceremony stationery',
    category: 'love',
    defaults: {
      format: 'flyer',
      paletteId: 'ivory-gold',
      frameStyle: 'crest',
      motif: 'laurel-crest',
      fontPair: 'editorial',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'TOGETHER WITH THEIR FAMILIES',
      headline: 'Adaeze & Femi',
      recipient: 'Request the Pleasure of Your Company',
      message: 'Join us as we exchange vows and celebrate the beginning of our forever over dinner and dancing.',
      eventDetails: 'SAT, FEB 14, 2027 • 1:00 PM • LAGOS ORIENTAL',
      sender: 'Aso-Ebi: Champagne & Terracotta',
      monogram: 'A&F',
      badgeText: 'SAVE THE DATE',
    },
  },
  {
    id: 'love-letter-wax-seal',
    title: 'To My Dearest Card',
    subtitle: 'Romantic anniversary & love note',
    category: 'love',
    defaults: {
      format: 'card',
      paletteId: 'burgundy-sand',
      frameStyle: 'stamp',
      motif: 'wax-seal',
      fontPair: 'editorial',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'HAPPY ANNIVERSARY',
      headline: 'Still Choosing You',
      recipient: 'My Dearest Chisom',
      message: 'Every season with you feels like coming home. Thank you for your patience, warmth, and endless laughter.',
      eventDetails: 'FIVE YEARS & FOREVER TO GO',
      sender: 'All My Heart, David',
      monogram: 'C&D',
      badgeText: 'WITH LOVE',
    },
  },
  {
    id: 'owambe-detty-december',
    title: 'Detty December Flyer',
    subtitle: 'Geometric cultural festival poster',
    category: 'festive-nigeria',
    defaults: {
      format: 'flyer',
      paletteId: 'espresso-champagne',
      frameStyle: 'adire-geometric',
      motif: 'sunburst-compass',
      fontPair: 'modern',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'LAGOS FESTIVE EDITION',
      headline: 'Harmattan Nights',
      recipient: 'Live Percussion • Afrobeats • Art & Food',
      message: 'Gather your day-ones for an open-air December evening celebrating rhythm, style, and homecoming.',
      eventDetails: 'DEC 26 • 6:00 PM TILL LATE • VICTORIA ISLAND',
      sender: 'Curated by Eko Cultural House',
      monogram: 'EC',
      badgeText: 'DEC 26',
    },
  },
  {
    id: 'owambe-family-thanksgiving',
    title: 'Royal Thanksgiving Flyer',
    subtitle: 'Family celebration & reception card',
    category: 'festive-nigeria',
    defaults: {
      format: 'flyer',
      paletteId: 'olive-linen',
      frameStyle: 'adire-geometric',
      motif: 'wheat-sheaf',
      fontPair: 'classic',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'FAMILY THANKSGIVING & RECEPTION',
      headline: 'Season of Gratitude',
      recipient: 'Honoring 40 Years of Grace',
      message: 'With grateful hearts, we invite family, friends, and well-wishers to dine and rejoice with us.',
      eventDetails: 'SUNDAY • 2:00 PM • CIVIC CENTRE BANQUET HALL',
      sender: 'The Okafor & Balogun Families',
      monogram: 'OB',
      badgeText: 'CELEBRATION',
    },
  },
  {
    id: 'graduation-milestone-card',
    title: 'Honors Graduation Card',
    subtitle: 'Academic crest announcement',
    category: 'birthday',
    defaults: {
      format: 'card',
      paletteId: 'olive-linen',
      frameStyle: 'crest',
      motif: 'laurel-crest',
      fontPair: 'classic',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'CLASS OF 2026 HONORS',
      headline: 'She Did It!',
      recipient: 'Congratulations, Dr. Toluwanimi',
      message: 'Years of dedication, late nights, and unwavering grace have led to this proud milestone.',
      eventDetails: 'CONVOCATION DINNER • SATURDAY 6 PM',
      sender: 'Proudly Celebrated by Family',
      monogram: 'TD',
      badgeText: 'HONORS',
    },
  },
  {
    id: 'logo-heirloom-monogram',
    title: 'Heirloom Monogram Logo',
    subtitle: 'Circular celebration & brand crest',
    category: 'logos',
    defaults: {
      format: 'logo',
      paletteId: 'terracotta-cream',
      frameStyle: 'crest',
      motif: 'monogram-ring',
      fontPair: 'editorial',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'EST. 2026',
      headline: 'ATELIER SOLA',
      recipient: 'BESPOKE GIFTING & EVENTS',
      message: 'Handcrafted seasonal keepsakes & festive stationery',
      eventDetails: 'LAGOS • LONDON',
      sender: 'ATELIER SOLA',
      monogram: 'AS',
      badgeText: 'SEAL',
    },
  },
  {
    id: 'logo-diamond-emblem',
    title: 'Diamond House Logo',
    subtitle: 'Geometric brand & event emblem',
    category: 'logos',
    defaults: {
      format: 'logo',
      paletteId: 'espresso-champagne',
      frameStyle: 'minimal-editorial',
      motif: 'diamond-shield',
      fontPair: 'modern',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'OFFICIAL MARK',
      headline: 'KORA STUDIO',
      recipient: 'FESTIVE COLLECTION',
      message: 'Clean architectural identity mark',
      eventDetails: 'EST. 2026',
      sender: 'KORA',
      monogram: 'KS',
      badgeText: 'MARK',
    },
  },
  {
    id: 'logo-jubilee-seal',
    title: 'Jubilee Botanical Seal',
    subtitle: 'Minimalist wedding & holiday logo',
    category: 'logos',
    defaults: {
      format: 'logo',
      paletteId: 'forest-ivory',
      frameStyle: 'double-border',
      motif: 'laurel-crest',
      fontPair: 'classic',
      alignment: 'center',
      showOrnament: true,
      showBorder: true,
      kicker: 'CELEBRATION EMBLEM',
      headline: 'THE OLUFEMIS',
      recipient: 'HOLIDAY & FAMILY ARCHIVE',
      message: 'Timeless mark for cards, ribbons, and gift tags',
      eventDetails: 'DEC 2026',
      sender: 'OLUFEMI HOUSE',
      monogram: 'FO',
      badgeText: '2026',
    },
  },
]

export function getPaletteById(paletteId: string): CelebrationPalette {
  return CELEBRATION_PALETTES.find((p) => p.id === paletteId) || CELEBRATION_PALETTES[0]
}

export function getFormatSpec(format: CelebrationFormat) {
  return CELEBRATION_FORMATS.find((f) => f.id === format) || CELEBRATION_FORMATS[0]
}

export function createDesignFromTemplate(templateId: string): CelebrationDesignState {
  const tpl = CELEBRATION_TEMPLATES.find((t) => t.id === templateId) || CELEBRATION_TEMPLATES[0]
  return {
    templateId: tpl.id,
    category: tpl.category,
    ...tpl.defaults,
  }
}

export function escapeXml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Word-wraps text cleanly for SVG <tspan> lines so user-typed copy never clips.
 */
export function wrapSvgText(text: string, maxCharsPerLine: number, maxLines: number = 4): string[] {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim()
  if (!cleaned) return []

  const words = cleaned.split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    if (!current) {
      current = word
      continue
    }
    if ((current + ' ' + word).length <= maxCharsPerLine) {
      current += ' ' + word
    } else {
      lines.push(current)
      current = word
      if (lines.length === maxLines - 1) {
        break
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current)
  }

  // Append remaining words clipped cleanly if over maxLines
  const consumedWordCount = lines.join(' ').split(' ').length
  if (consumedWordCount < words.length && lines.length > 0) {
    const last = lines[lines.length - 1]
    lines[lines.length - 1] = last.length > maxCharsPerLine - 3
      ? last.slice(0, Math.max(1, maxCharsPerLine - 3)) + '...'
      : last + '...'
  }

  return lines
}

function getFontFamilies(fontPair: CelebrationFontPair) {
  if (fontPair === 'modern') {
    return {
      display: "'Inter', 'Helvetica Neue', Arial, sans-serif",
      body: "'Inter', 'Helvetica Neue', Arial, sans-serif",
      mono: "'Courier New', Courier, monospace",
    }
  }
  if (fontPair === 'classic') {
    return {
      display: "Georgia, 'Times New Roman', serif",
      body: "Georgia, 'Times New Roman', serif",
      mono: "'Courier New', Courier, monospace",
    }
  }
  return {
    display: "Georgia, 'Times New Roman', serif",
    body: "'Inter', 'Helvetica Neue', Arial, sans-serif",
    mono: "'Courier New', Courier, monospace",
  }
}

function renderFrameSvg(
  style: CelebrationFrameStyle,
  w: number,
  h: number,
  p: CelebrationPalette
): string {
  const m = 42
  if (style === 'arch') {
    const archR = (w - m * 2) / 2
    const archY = m + archR * 0.72
    return `
      <rect x="${m - 12}" y="${m - 12}" width="${w - (m - 12) * 2}" height="${h - (m - 12) * 2}" rx="20" fill="${p.surface}" stroke="${p.border}" stroke-width="1.5" />
      <path d="M ${m + 20} ${h - m - 16} L ${m + 20} ${archY} A ${archR - 20} ${archR * 0.72} 0 0 1 ${w - m - 20} ${archY} L ${w - m - 20} ${h - m - 16} Z" fill="${p.bg}" stroke="${p.accent}" stroke-width="2" />
      <path d="M ${m + 32} ${h - m - 28} L ${m + 32} ${archY + 4} A ${archR - 32} ${archR * 0.68} 0 0 1 ${w - m - 32} ${archY + 4} L ${w - m - 32} ${h - m - 28} Z" fill="none" stroke="${p.border}" stroke-width="1" />
    `
  }

  if (style === 'double-border') {
    return `
      <rect x="${m}" y="${m}" width="${w - m * 2}" height="${h - m * 2}" fill="none" stroke="${p.accent}" stroke-width="2" />
      <rect x="${m + 14}" y="${m + 14}" width="${w - (m + 14) * 2}" height="${h - (m + 14) * 2}" fill="${p.surface}" stroke="${p.border}" stroke-width="1.25" />
      <rect x="${m - 6}" y="${m - 6}" width="12" height="12" fill="${p.accent}" />
      <rect x="${w - m - 6}" y="${m - 6}" width="12" height="12" fill="${p.accent}" />
      <rect x="${m - 6}" y="${h - m - 6}" width="12" height="12" fill="${p.accent}" />
      <rect x="${w - m - 6}" y="${h - m - 6}" width="12" height="12" fill="${p.accent}" />
    `
  }

  if (style === 'stamp') {
    const dots: string[] = []
    const step = 36
    for (let x = m; x <= w - m; x += step) {
      dots.push(`<circle cx="${x}" cy="${m}" r="5" fill="${p.bg}" />`)
      dots.push(`<circle cx="${x}" cy="${h - m}" r="5" fill="${p.bg}" />`)
    }
    for (let y = m; y <= h - m; y += step) {
      dots.push(`<circle cx="${m}" cy="${y}" r="5" fill="${p.bg}" />`)
      dots.push(`<circle cx="${w - m}" cy="${y}" r="5" fill="${p.bg}" />`)
    }
    return `
      <rect x="${m}" y="${m}" width="${w - m * 2}" height="${h - m * 2}" fill="${p.surface}" stroke="${p.border}" stroke-width="1.5" />
      ${dots.join('')}
      <rect x="${m + 24}" y="${m + 24}" width="${w - (m + 24) * 2}" height="${h - (m + 24) * 2}" fill="${p.bg}" stroke="${p.accent}" stroke-width="1.5" stroke-dasharray="6 6" />
    `
  }

  if (style === 'bauhaus') {
    return `
      <rect x="${m}" y="${m}" width="${w - m * 2}" height="${h - m * 2}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="2" />
      <rect x="${m}" y="${m}" width="${(w - m * 2) * 0.28}" height="20" fill="${p.accent}" />
      <rect x="${m + (w - m * 2) * 0.31}" y="${m}" width="${(w - m * 2) * 0.14}" height="20" fill="${p.ink}" />
      <circle cx="${w - m - 46}" cy="${m + 52}" r="22" fill="${p.accent}" />
      <rect x="${m + 24}" y="${h - m - 26}" width="${w - (m + 24) * 2}" height="3" fill="${p.accent}" />
    `
  }

  if (style === 'crest') {
    return `
      <rect x="${m}" y="${m}" width="${w - m * 2}" height="${h - m * 2}" rx="28" fill="${p.surface}" stroke="${p.border}" stroke-width="1.5" />
      <rect x="${m + 18}" y="${m + 18}" width="${w - (m + 18) * 2}" height="${h - (m + 18) * 2}" rx="20" fill="${p.bg}" stroke="${p.accent}" stroke-width="1.5" />
      <line x1="${w / 2 - 90}" y1="${m + 18}" x2="${w / 2 + 90}" y2="${m + 18}" stroke="${p.bg}" stroke-width="6" />
      <line x1="${w / 2 - 90}" y1="${h - m - 18}" x2="${w / 2 + 90}" y2="${h - m - 18}" stroke="${p.bg}" stroke-width="6" />
    `
  }

  if (style === 'adire-geometric') {
    const chevrons: string[] = []
    const step = 40
    for (let x = m + 16; x <= w - m - 36; x += step) {
      chevrons.push(`<polygon points="${x},${m + 18} ${x + 14},${m + 6} ${x + 28},${m + 18} ${x + 14},${m + 30}" fill="none" stroke="${p.accent}" stroke-width="1.75" />`)
      chevrons.push(`<polygon points="${x},${h - m - 18} ${x + 14},${h - m - 30} ${x + 28},${h - m - 18} ${x + 14},${h - m - 6}" fill="none" stroke="${p.accent}" stroke-width="1.75" />`)
    }
    return `
      <rect x="${m}" y="${m}" width="${w - m * 2}" height="${h - m * 2}" fill="${p.surface}" stroke="${p.accent}" stroke-width="2" />
      ${chevrons.join('')}
      <rect x="${m + 20}" y="${m + 42}" width="${w - (m + 20) * 2}" height="${h - (m + 42) * 2}" fill="${p.bg}" stroke="${p.border}" stroke-width="1.5" />
    `
  }

  // minimal-editorial
  return `
    <rect x="${m}" y="${m}" width="${w - m * 2}" height="${h - m * 2}" fill="none" stroke="${p.border}" stroke-width="1.5" />
    <line x1="${m}" y1="${m + 78}" x2="${w - m}" y2="${m + 78}" stroke="${p.border}" stroke-width="1" />
    <line x1="${m}" y1="${h - m - 78}" x2="${w - m}" y2="${h - m - 78}" stroke="${p.border}" stroke-width="1" />
  `
}

function renderMotifSvg(
  motif: CelebrationMotif,
  cx: number,
  cy: number,
  scale: number,
  p: CelebrationPalette,
  monogram: string
): string {
  const safeMono = escapeXml((monogram || 'PA').slice(0, 3).toUpperCase())

  switch (motif) {
    case 'evergreen-pine':
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <polygon points="0,-54 -28,-12 28,-12" fill="${p.accent}" />
          <polygon points="0,-28 -38,18 38,18" fill="${p.accent}" />
          <polygon points="0,-2 -48,46 48,46" fill="${p.accent}" />
          <rect x="-7" y="46" width="14" height="16" fill="${p.ink}" />
          <circle cx="0" cy="-64" r="5" fill="${p.ink}" />
          <circle cx="-18" cy="6" r="3.5" fill="${p.bg}" />
          <circle cx="16" cy="24" r="3.5" fill="${p.bg}" />
          <circle cx="-12" cy="34" r="3.5" fill="${p.bg}" />
        </g>
      `
    case 'botanical-wreath':
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <circle cx="0" cy="0" r="46" fill="none" stroke="${p.accent}" stroke-width="2" />
          <circle cx="0" cy="0" r="38" fill="none" stroke="${p.border}" stroke-width="1.2" />
          <ellipse cx="-44" cy="-14" rx="11" ry="5" transform="rotate(-35 -44 -14)" fill="${p.accent}" />
          <ellipse cx="-46" cy="8" rx="11" ry="5" transform="rotate(20 -46 8)" fill="${p.accent}" />
          <ellipse cx="-32" cy="34" rx="11" ry="5" transform="rotate(55 -32 34)" fill="${p.accent}" />
          <ellipse cx="44" cy="-14" rx="11" ry="5" transform="rotate(35 44 -14)" fill="${p.accent}" />
          <ellipse cx="46" cy="8" rx="11" ry="5" transform="rotate(-20 46 8)" fill="${p.accent}" />
          <ellipse cx="32" cy="34" rx="11" ry="5" transform="rotate(-55 32 34)" fill="${p.accent}" />
          <circle cx="0" cy="-46" r="5" fill="${p.ink}" />
          <circle cx="-14" cy="-43" r="3.5" fill="${p.accent}" />
          <circle cx="14" cy="-43" r="3.5" fill="${p.accent}" />
          <text x="0" y="9" text-anchor="middle" font-family="Georgia, serif" font-size="24" font-weight="700" fill="${p.ink}" letter-spacing="2">${safeMono}</text>
        </g>
      `
    case 'crescent-lantern':
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <line x1="0" y1="-64" x2="0" y2="-40" stroke="${p.accent}" stroke-width="2" />
          <path d="M -18,-34 Q 0,-52 18,-34 Z" fill="${p.accent}" />
          <rect x="-20" y="-34" width="40" height="54" rx="6" fill="none" stroke="${p.accent}" stroke-width="2.5" />
          <path d="M -10,20 L -10,-16 A 10 10 0 0 1 10,-16 L 10,20 Z" fill="${p.accent}" opacity="0.28" />
          <circle cx="0" cy="-2" r="7" fill="${p.accent}" />
          <polygon points="-16,20 16,20 10,32 -10,32" fill="${p.accent}" />
          <path d="M 46,-28 A 20 20 0 1 0 64,-2 A 16 16 0 1 1 46,-28 Z" fill="${p.accent}" />
          <circle cx="-48" cy="-14" r="4" fill="${p.accent}" />
          <circle cx="-48" cy="10" r="2.5" fill="${p.border}" />
        </g>
      `
    case 'sunburst-compass':
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <circle cx="0" cy="0" r="42" fill="none" stroke="${p.border}" stroke-width="1.5" />
          <circle cx="0" cy="0" r="18" fill="${p.accent}" />
          <line x1="0" y1="-56" x2="0" y2="-24" stroke="${p.accent}" stroke-width="2.5" />
          <line x1="0" y1="24" x2="0" y2="56" stroke="${p.accent}" stroke-width="2.5" />
          <line x1="-56" y1="0" x2="-24" y2="0" stroke="${p.accent}" stroke-width="2.5" />
          <line x1="24" y1="0" x2="56" y2="0" stroke="${p.accent}" stroke-width="2.5" />
          <line x1="-36" y1="-36" x2="-18" y2="-18" stroke="${p.accent}" stroke-width="2" />
          <line x1="36" y1="-36" x2="18" y2="-18" stroke="${p.accent}" stroke-width="2" />
          <line x1="-36" y1="36" x2="-18" y2="18" stroke="${p.accent}" stroke-width="2" />
          <line x1="36" y1="36" x2="18" y2="18" stroke="${p.accent}" stroke-width="2" />
          <text x="0" y="6" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="${p.accentInk}" letter-spacing="1">${safeMono}</text>
        </g>
      `
    case 'wax-seal':
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <circle cx="0" cy="0" r="44" fill="${p.accent}" />
          <circle cx="0" cy="0" r="35" fill="none" stroke="${p.accentInk}" stroke-width="1.5" stroke-dasharray="4 3" />
          <path d="M 0,14 C -18,2 -24,-10 -14,-18 C -7,-24 0,-16 0,-11 C 0,-16 7,-24 14,-18 C 24,-10 18,2 0,14 Z" fill="${p.accentInk}" />
        </g>
      `
    case 'laurel-crest':
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <path d="M -46,24 C -56,-8 -42,-42 -12,-48" fill="none" stroke="${p.accent}" stroke-width="2.2" />
          <path d="M 46,24 C 56,-8 42,-42 12,-48" fill="none" stroke="${p.accent}" stroke-width="2.2" />
          <ellipse cx="-48" cy="-8" rx="9" ry="4" transform="rotate(-40 -48 -8)" fill="${p.accent}" />
          <ellipse cx="-42" cy="-26" rx="9" ry="4" transform="rotate(-20 -42 -26)" fill="${p.accent}" />
          <ellipse cx="-44" cy="12" rx="9" ry="4" transform="rotate(-65 -44 12)" fill="${p.accent}" />
          <ellipse cx="48" cy="-8" rx="9" ry="4" transform="rotate(40 48 -8)" fill="${p.accent}" />
          <ellipse cx="42" cy="-26" rx="9" ry="4" transform="rotate(20 42 -26)" fill="${p.accent}" />
          <ellipse cx="44" cy="12" rx="9" ry="4" transform="rotate(65 44 12)" fill="${p.accent}" />
          <circle cx="0" cy="-48" r="5" fill="${p.accent}" />
          <text x="0" y="9" text-anchor="middle" font-family="Georgia, serif" font-size="26" font-weight="700" fill="${p.ink}" letter-spacing="2">${safeMono}</text>
        </g>
      `
    case 'monogram-ring':
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <circle cx="0" cy="0" r="64" fill="none" stroke="${p.accent}" stroke-width="2.5" />
          <circle cx="0" cy="0" r="54" fill="${p.surface}" stroke="${p.border}" stroke-width="1.25" />
          <rect x="-12" y="-68" width="24" height="8" rx="4" fill="${p.accent}" />
          <rect x="-12" y="60" width="24" height="8" rx="4" fill="${p.accent}" />
          <text x="0" y="15" text-anchor="middle" font-family="Georgia, serif" font-size="44" font-weight="700" fill="${p.ink}" letter-spacing="4">${safeMono}</text>
        </g>
      `
    case 'diamond-shield':
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <polygon points="0,-66 66,0 0,66 -66,0" fill="none" stroke="${p.accent}" stroke-width="2.5" />
          <polygon points="0,-54 54,0 0,54 -54,0" fill="${p.surface}" stroke="${p.border}" stroke-width="1.25" />
          <text x="0" y="14" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="38" font-weight="700" fill="${p.ink}" letter-spacing="4">${safeMono}</text>
        </g>
      `
    case 'wheat-sheaf':
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <line x1="0" y1="42" x2="0" y2="-40" stroke="${p.accent}" stroke-width="2.2" />
          <line x1="0" y1="36" x2="-24" y2="-28" stroke="${p.accent}" stroke-width="1.8" />
          <line x1="0" y1="36" x2="24" y2="-28" stroke="${p.accent}" stroke-width="1.8" />
          <ellipse cx="0" cy="-42" rx="5" ry="11" fill="${p.accent}" />
          <ellipse cx="-14" cy="-24" rx="5" ry="10" transform="rotate(-28 -14 -24)" fill="${p.accent}" />
          <ellipse cx="14" cy="-24" rx="5" ry="10" transform="rotate(28 14 -24)" fill="${p.accent}" />
          <ellipse cx="-24" cy="-6" rx="5" ry="10" transform="rotate(-36 -24 -6)" fill="${p.accent}" />
          <ellipse cx="24" cy="-6" rx="5" ry="10" transform="rotate(36 24 -6)" fill="${p.accent}" />
          <rect x="-14" y="16" width="28" height="6" rx="3" fill="${p.ink}" />
        </g>
      `
    case 'geometric-confetti':
    default:
      return `
        <g transform="translate(${cx}, ${cy}) scale(${scale})">
          <rect x="-56" y="-20" width="16" height="16" transform="rotate(25 -48 -12)" fill="${p.accent}" />
          <circle cx="-18" cy="-32" r="8" fill="${p.ink}" />
          <polygon points="18,-36 30,-16 6,-16" fill="${p.accent}" />
          <circle cx="50" cy="-14" r="6" fill="${p.accent}" />
          <rect x="-32" y="10" width="64" height="28" rx="14" fill="${p.accent}" />
          <text x="0" y="29" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="${p.accentInk}" letter-spacing="2">${safeMono}</text>
        </g>
      `
  }
}

/**
 * Generates a complete, flat, self-contained vector SVG string for any celebration flyer,
 * greeting card, story invite, or brand/celebration logo. Zero gradients, zero drop-shadows.
 */
export function buildCelebrationSvg(design: CelebrationDesignState): string {
  const spec = getFormatSpec(design.format)
  const w = spec.width
  const h = spec.height
  const p = getPaletteById(design.paletteId)
  const fonts = getFontFamilies(design.fontPair)
  const isLogo = design.format === 'logo'
  const isLeft = design.alignment === 'left' && !isLogo
  const anchor = isLeft ? 'start' : 'middle'
  const textX = isLeft ? 98 : w / 2

  const frameSvg = design.showBorder ? renderFrameSvg(design.frameStyle, w, h, p) : ''

  if (isLogo) {
    const emblemScale = 1.65
    const emblemY = h * 0.39
    const motifSvg = design.showOrnament
      ? renderMotifSvg(design.motif, w / 2, emblemY, emblemScale, p, design.monogram)
      : ''

    const headlineLines = wrapSvgText(design.headline, 18, 2)
    const headlineY = design.showOrnament ? h * 0.64 : h * 0.45
    const headlineSvg = headlineLines
      .map(
        (line, i) =>
          `<text x="${w / 2}" y="${headlineY + i * 56}" text-anchor="middle" font-family="${fonts.display}" font-size="48" font-weight="700" fill="${p.ink}" letter-spacing="6">${escapeXml(line.toUpperCase())}</text>`
      )
      .join('')

    const subY = headlineY + headlineLines.length * 56 + 18
    const kickerSvg = design.kicker
      ? `<text x="${w / 2}" y="${h * 0.16}" text-anchor="middle" font-family="${fonts.mono}" font-size="15" font-weight="600" fill="${p.accent}" letter-spacing="5">${escapeXml(design.kicker.toUpperCase())}</text>`
      : ''

    const recipientSvg = design.recipient
      ? `<text x="${w / 2}" y="${subY}" text-anchor="middle" font-family="${fonts.body}" font-size="17" font-weight="600" fill="${p.mutedInk}" letter-spacing="4">${escapeXml(design.recipient.toUpperCase())}</text>`
      : ''

    const detailsSvg = design.eventDetails
      ? `<line x1="${w / 2 - 48}" y1="${subY + 34}" x2="${w / 2 + 48}" y2="${subY + 34}" stroke="${p.accent}" stroke-width="2" />
         <text x="${w / 2}" y="${subY + 66}" text-anchor="middle" font-family="${fonts.mono}" font-size="14" font-weight="600" fill="${p.mutedInk}" letter-spacing="4">${escapeXml(design.eventDetails.toUpperCase())}</text>`
      : ''

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXml(design.headline)}">
  <rect width="${w}" height="${h}" fill="${p.bg}" />
  ${frameSvg}
  ${kickerSvg}
  ${motifSvg}
  ${headlineSvg}
  ${recipientSvg}
  ${detailsSvg}
</svg>`
  }

  // Flyer / Greeting Card / Story layout coordinates
  const isStory = design.format === 'story'
  const isCard = design.format === 'card'

  const badgeY = isStory ? 132 : isCard ? 116 : 118
  const motifY = isStory ? 268 : isCard ? 214 : 230
  const kickerY = design.showOrnament
    ? isStory
      ? 392
      : isCard
        ? 316
        : 344
    : isStory
      ? 230
      : 196

  const headlineFontSize = isStory ? 54 : isCard ? 54 : 58
  const headlineMaxChars = isStory ? 16 : 18
  const headlineLines = wrapSvgText(design.headline, headlineMaxChars, 3)
  const headlineStartY = kickerY + 62
  const headlineLineHeight = headlineFontSize + 10

  const recipientLines = wrapSvgText(design.recipient, isStory ? 28 : 34, 2)
  const recipientStartY = headlineStartY + Math.max(1, headlineLines.length) * headlineLineHeight + 18

  const dividerY = recipientStartY + Math.max(1, recipientLines.length) * 32 + 12

  const messageLines = wrapSvgText(design.message, isStory ? 34 : 42, 4)
  const messageStartY = dividerY + 42

  const detailsBoxY = h - (isStory ? 248 : isCard ? 196 : 210)
  const senderY = h - (isStory ? 124 : isCard ? 106 : 110)

  const badgeWidth = Math.min(260, Math.max(120, (design.badgeText.length || 4) * 11 + 40))
  const badgeX = isLeft ? 98 : w / 2 - badgeWidth / 2
  const badgeTextX = isLeft ? 98 + badgeWidth / 2 : w / 2

  const badgeSvg = design.badgeText.trim()
    ? `<rect x="${badgeX}" y="${badgeY - 22}" width="${badgeWidth}" height="34" rx="8" fill="${p.accent}" />
       <text x="${badgeTextX}" y="${badgeY}" text-anchor="middle" font-family="${fonts.mono}" font-size="13" font-weight="700" fill="${p.accentInk}" letter-spacing="3">${escapeXml(design.badgeText.toUpperCase())}</text>`
    : ''

  const motifSvg = design.showOrnament
    ? renderMotifSvg(
        design.motif,
        isLeft ? 154 : w / 2,
        motifY,
        isCard ? 1.0 : 1.08,
        p,
        design.monogram
      )
    : ''

  const kickerSvg = design.kicker.trim()
    ? `<text x="${textX}" y="${kickerY}" text-anchor="${anchor}" font-family="${fonts.mono}" font-size="15" font-weight="700" fill="${p.accent}" letter-spacing="4">${escapeXml(design.kicker.toUpperCase())}</text>`
    : ''

  const headlineSvg = headlineLines
    .map(
      (line, idx) =>
        `<text x="${textX}" y="${headlineStartY + idx * headlineLineHeight}" text-anchor="${anchor}" font-family="${fonts.display}" font-size="${headlineFontSize}" font-weight="700" fill="${p.ink}" letter-spacing="${design.fontPair === 'modern' ? '1' : '0'}">${escapeXml(line)}</text>`
    )
    .join('')

  const recipientSvg = recipientLines
    .map(
      (line, idx) =>
        `<text x="${textX}" y="${recipientStartY + idx * 30}" text-anchor="${anchor}" font-family="${fonts.body}" font-size="22" font-weight="600" fill="${p.accent}">${escapeXml(line)}</text>`
    )
    .join('')

  const dividerSvg = isLeft
    ? `<line x1="98" y1="${dividerY}" x2="210" y2="${dividerY}" stroke="${p.border}" stroke-width="2" />`
    : `<line x1="${w / 2 - 58}" y1="${dividerY}" x2="${w / 2 + 58}" y2="${dividerY}" stroke="${p.border}" stroke-width="2" />`

  const messageSvg = messageLines
    .map(
      (line, idx) =>
        `<text x="${textX}" y="${messageStartY + idx * 34}" text-anchor="${anchor}" font-family="${fonts.body}" font-size="20" font-weight="400" fill="${p.mutedInk}">${escapeXml(line)}</text>`
    )
    .join('')

  const detailsLines = wrapSvgText(design.eventDetails, isStory ? 34 : 44, 2)
  const detailsSvg = detailsLines.length
    ? `<rect x="92" y="${detailsBoxY - 30}" width="${w - 184}" height="${detailsLines.length > 1 ? 74 : 52}" rx="10" fill="${p.surface}" stroke="${p.border}" stroke-width="1.25" />
       ${detailsLines
         .map(
           (line, idx) =>
             `<text x="${w / 2}" y="${detailsBoxY + idx * 24}" text-anchor="middle" font-family="${fonts.mono}" font-size="14" font-weight="700" fill="${p.ink}" letter-spacing="2.2">${escapeXml(line.toUpperCase())}</text>`
         )
         .join('')}`
    : ''

  const senderSvg = design.sender.trim()
    ? `<text x="${textX}" y="${senderY}" text-anchor="${anchor}" font-family="${fonts.display}" font-size="21" font-style="italic" font-weight="500" fill="${p.ink}">${escapeXml(design.sender)}</text>`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXml(design.headline)}">
  <rect width="${w}" height="${h}" fill="${p.bg}" />
  ${frameSvg}
  ${badgeSvg}
  ${motifSvg}
  ${kickerSvg}
  ${headlineSvg}
  ${recipientSvg}
  ${dividerSvg}
  ${messageSvg}
  ${detailsSvg}
  ${senderSvg}
</svg>`
}
