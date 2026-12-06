import path from 'path'
import { mkdir, readFile, writeFile } from 'fs/promises'
import os from 'os'
import { randomUUID } from 'crypto'
import { isR2Enabled, readJsonObject, uploadObject } from '@/lib/storage'

export interface ShowcaseTrack {
  id: string
  title: string
  vibe: string
  bpm: number
  prompt: string
  cover: string
  src: string
  durationLabel: string
  updatedAt?: string
  isCustom?: boolean
}

export const DEFAULT_SHOWCASE_TRACKS: ShowcaseTrack[] = [
  {
    id: 'come-inside',
    title: 'come inside',
    vibe: 'Vocal Pop',
    bpm: 120,
    prompt:
      'Dreamy electro-pop anthem with expressive lead vocals, warm synth arpeggios, and crisp four-on-the-floor drums.',
    cover: '/images/cover-come-inside.jpg',
    src: '/audio/come-inside-vocal.mp3',
    durationLabel: '0:42',
  },
  {
    id: 'golden-hour',
    title: 'golden hour',
    vibe: 'Afrobeats',
    bpm: 108,
    prompt:
      'Sunlit Afrobeats groove with talking drums, warm Rhodes electric piano, and rhythmic palm-wine guitar.',
    cover: '/images/album-lagos-sunset.jpg',
    src: '/audio/lagos-sunset.mp3',
    durationLabel: '0:19',
  },
  {
    id: 'midnight-log',
    title: 'midnight log',
    vibe: 'Amapiano',
    bpm: 113,
    prompt:
      'Deep late-night Amapiano groove with resonant log drums, lush jazzy chords, and crisp shakers.',
    cover: '/images/album-eko-midnight.jpg',
    src: '/audio/eko-midnight.mp3',
    durationLabel: '0:18',
  },
  {
    id: 'homesick',
    title: 'homesick',
    vibe: 'Indie Vocal',
    bpm: 74,
    prompt:
      'Intimate indie pop ballad with airy vocals, fingerpicked acoustic guitar, and warm analog swells.',
    cover: '/images/cover-homesick.jpg',
    src: '/audio/homesick-vocal.mp3',
    durationLabel: '0:45',
  },
  {
    id: 'palm-shade',
    title: 'palm shade',
    vibe: 'Highlife',
    bpm: 102,
    prompt:
      'Warm West African Highlife with melodic nylon guitar riffs, syncopated clave, and smooth walking bass.',
    cover: '/images/album-palm-wine.jpg',
    src: '/audio/palm-wine-breeze.mp3',
    durationLabel: '0:20',
  },
  {
    id: 'velvet-echo',
    title: 'velvet echo',
    vibe: 'Afro-Soul',
    bpm: 98,
    prompt:
      'Laid-back Alté Afro-Soul with electric piano ninths, swung rim clicks, and delicate kalimba accents.',
    cover: '/images/album-zaria-gold.jpg',
    src: '/audio/zaria-gold.mp3',
    durationLabel: '0:20',
  },
]

const SHOWCASE_TRACKS_KEY = 'showcase/tracks.json'
const LOCAL_MEDIA_DIR = path.join(os.tmpdir(), 'pictura-storage', 'showcase-media')

const ALLOWED_AUDIO_TYPES: Record<string, string> = {
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/webm': '.webm',
}

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

export const MAX_AUDIO_BYTES = 15 * 1024 * 1024 // 15 MB
export const MAX_COVER_BYTES = 5 * 1024 * 1024 // 5 MB

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  if (
    trimmed.startsWith('/audio/') ||
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('/api/showcase-tracks/media/')
  ) {
    return !trimmed.includes('..')
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function validateTrackMetadata(input: {
  title?: unknown
  vibe?: unknown
  bpm?: unknown
  prompt?: unknown
  durationLabel?: unknown
}):
  | {
      ok: true
      value: {
        title: string
        vibe: string
        bpm: number
        prompt: string
        durationLabel: string
      }
    }
  | { ok: false; error: string } {
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  const vibe = typeof input.vibe === 'string' ? input.vibe.trim() : ''
  const prompt = typeof input.prompt === 'string' ? input.prompt.trim() : ''
  const durationLabel =
    typeof input.durationLabel === 'string' && input.durationLabel.trim()
      ? input.durationLabel.trim().slice(0, 16)
      : '0:30'
  const bpmNum = Number(input.bpm)

  if (title.length < 1 || title.length > 80) {
    return { ok: false, error: 'Track title must be between 1 and 80 characters.' }
  }
  if (vibe.length < 1 || vibe.length > 40) {
    return { ok: false, error: 'Genre / vibe must be between 1 and 40 characters.' }
  }
  if (prompt.length < 4 || prompt.length > 360) {
    return { ok: false, error: 'Prompt description must be between 4 and 360 characters.' }
  }
  if (!Number.isFinite(bpmNum) || bpmNum < 40 || bpmNum > 220) {
    return { ok: false, error: 'BPM must be a number between 40 and 220.' }
  }

  return {
    ok: true,
    value: {
      title,
      vibe,
      bpm: Math.round(bpmNum),
      prompt,
      durationLabel,
    },
  }
}

export function resolveSafeMediaFilename(raw: string): string | null {
  if (!/^[a-zA-Z0-9_-]+\.(mp3|wav|ogg|m4a|webm|jpg|png|webp)$/.test(raw)) {
    return null
  }
  const resolved = path.resolve(LOCAL_MEDIA_DIR, raw)
  const baseWithSep = LOCAL_MEDIA_DIR.endsWith(path.sep)
    ? LOCAL_MEDIA_DIR
    : `${LOCAL_MEDIA_DIR}${path.sep}`
  if (!resolved.startsWith(baseWithSep)) {
    return null
  }
  return resolved
}

export function getMimeTypeForFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase()
  switch (ext) {
    case '.mp3':
      return 'audio/mpeg'
    case '.wav':
      return 'audio/wav'
    case '.ogg':
      return 'audio/ogg'
    case '.m4a':
      return 'audio/mp4'
    case '.webm':
      return 'audio/webm'
    case '.jpg':
      return 'image/jpeg'
    case '.png':
      return 'image/png'
    case '.webp':
      return 'image/webp'
    default:
      return 'application/octet-stream'
  }
}

export async function readLocalMediaFile(filename: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  const resolved = resolveSafeMediaFilename(filename)
  if (!resolved) return null
  try {
    const buffer = await readFile(resolved)
    return { buffer, contentType: getMimeTypeForFilename(filename) }
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return null
    throw err
  }
}

function resolveExtensionFromFile(
  file: File,
  allowedMap: Record<string, string>,
  fallbackExts: string[]
): { ext: string; contentType: string } | null {
  const mime = (file.type || '').toLowerCase().trim()
  if (mime && allowedMap[mime]) {
    return { ext: allowedMap[mime], contentType: mime }
  }
  const ext = path.extname(file.name || '').toLowerCase()
  if (fallbackExts.includes(ext)) {
    return { ext, contentType: getMimeTypeForFilename(`file${ext}`) }
  }
  return null
}

export async function storeShowcaseMediaFile(
  file: File,
  kind: 'audio' | 'cover'
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const maxSize = kind === 'audio' ? MAX_AUDIO_BYTES : MAX_COVER_BYTES
  if (file.size <= 0) {
    return { ok: false, error: `Uploaded ${kind} file is empty.` }
  }
  if (file.size > maxSize) {
    return {
      ok: false,
      error: `${kind === 'audio' ? 'Audio' : 'Cover image'} file exceeds ${Math.round(maxSize / (1024 * 1024))}MB limit.`,
    }
  }

  const matched =
    kind === 'audio'
      ? resolveExtensionFromFile(file, ALLOWED_AUDIO_TYPES, ['.mp3', '.wav', '.ogg', '.m4a', '.webm'])
      : resolveExtensionFromFile(file, ALLOWED_IMAGE_TYPES, ['.jpg', '.jpeg', '.png', '.webp'])

  if (!matched) {
    return {
      ok: false,
      error:
        kind === 'audio'
          ? 'Unsupported audio format. Upload MP3, WAV, OGG, M4A, or WebM.'
          : 'Unsupported image format. Upload JPG, PNG, or WebP.',
    }
  }

  const normalizedExt = matched.ext === '.jpeg' ? '.jpg' : matched.ext
  const filename = `${kind}-${randomUUID()}${normalizedExt}`
  const buffer = Buffer.from(await file.arrayBuffer())

  const hasCloudStorage =
    isR2Enabled() || Boolean(process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN.trim())

  if (hasCloudStorage) {
    const uploaded = await uploadObject(`showcase-media/${filename}`, buffer, matched.contentType)
    return { ok: true, url: uploaded.url }
  }

  // Confined local storage served securely via /api/showcase-tracks/media/[filename]
  await mkdir(LOCAL_MEDIA_DIR, { recursive: true })
  const safePath = resolveSafeMediaFilename(filename)
  if (!safePath) {
    return { ok: false, error: 'Failed to generate safe storage path.' }
  }
  await writeFile(safePath, buffer)
  return { ok: true, url: `/api/showcase-tracks/media/${filename}` }
}

export async function getShowcaseTracks(): Promise<ShowcaseTrack[]> {
  try {
    const stored = await readJsonObject<{ tracks?: ShowcaseTrack[] }>(SHOWCASE_TRACKS_KEY)
    if (stored && Array.isArray(stored.tracks) && stored.tracks.length > 0) {
      const sanitized = stored.tracks.filter(
        (t) =>
          t &&
          typeof t.id === 'string' &&
          typeof t.title === 'string' &&
          typeof t.src === 'string' &&
          typeof t.cover === 'string' &&
          isSafeMediaUrl(t.src) &&
          isSafeMediaUrl(t.cover)
      )
      if (sanitized.length > 0) return sanitized
    }
  } catch (err) {
    console.warn('[ShowcaseTracks] Falling back to default tracks:', err)
  }
  return DEFAULT_SHOWCASE_TRACKS
}

export async function saveShowcaseTracks(tracks: ShowcaseTrack[]): Promise<ShowcaseTrack[]> {
  await uploadObject(
    SHOWCASE_TRACKS_KEY,
    JSON.stringify({ tracks, updatedAt: new Date().toISOString() }, null, 2),
    'application/json'
  )
  return tracks
}

export async function resetShowcaseTracks(): Promise<ShowcaseTrack[]> {
  return saveShowcaseTracks(DEFAULT_SHOWCASE_TRACKS)
}
