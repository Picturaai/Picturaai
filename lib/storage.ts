import { createHash, createHmac } from 'crypto'
import { mkdir, readdir, readFile, writeFile } from 'fs/promises'
import os from 'os'
import path from 'path'
import { list, put } from '@vercel/blob'
import { matchesExactJsonBlobKey } from '@/lib/studio-gallery'

const EMPTY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
const LOCAL_STORAGE_ROOT = path.join(os.tmpdir(), 'pictura-storage')

function hasVercelBlobToken(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN.trim())
}

function resolveLocalStoragePath(key: string): string {
  const normalized = key.replace(/^\/+/, '')
  const resolved = path.resolve(LOCAL_STORAGE_ROOT, normalized)
  const rootWithSep = LOCAL_STORAGE_ROOT.endsWith(path.sep)
    ? LOCAL_STORAGE_ROOT
    : `${LOCAL_STORAGE_ROOT}${path.sep}`
  if (!resolved.startsWith(rootWithSep)) {
    throw new Error(`Invalid storage key "${key}"`)
  }
  return resolved
}

type R2Config = {
  bucket: string
  endpoint: URL
  publicDomain?: string
  accessKeyId: string
  secretAccessKey: string
}

function getR2Config(): R2Config | null {
  const bucket = process.env.CF_R2_BUCKET_NAME
  const endpointRaw = process.env.CF_R2_ENDPOINT
  const accessKeyId = process.env.CF_R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.CF_R2_SECRET_ACCESS_KEY

  if (!bucket || !endpointRaw || !accessKeyId || !secretAccessKey) return null

  const endpoint = new URL(endpointRaw.startsWith('http') ? endpointRaw : `https://${endpointRaw}`)
  const publicDomainRaw = process.env.CF_R2_PUBLIC_DOMAIN

  return {
    bucket,
    endpoint,
    accessKeyId,
    secretAccessKey,
    publicDomain: publicDomainRaw?.replace(/\/$/, ''),
  }
}

function encodePath(key: string): string {
  return key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

function resolveBucketPath(config: R2Config, key: string): string {
  const basePath = config.endpoint.pathname.replace(/\/$/, '')
  const encodedKey = encodePath(key)
  if (basePath.endsWith(`/${config.bucket}`)) return `${basePath}/${encodedKey}`
  if (basePath.length > 0) return `${basePath}/${config.bucket}/${encodedKey}`
  return `/${config.bucket}/${encodedKey}`
}

function resolveListPath(config: R2Config): string {
  const basePath = config.endpoint.pathname.replace(/\/$/, '')
  if (basePath.endsWith(`/${config.bucket}`)) return basePath
  if (basePath.length > 0) return `${basePath}/${config.bucket}`
  return `/${config.bucket}`
}

function toAmzDate(date: Date): string {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, '')
}

function sha256Hex(input: Buffer | string): string {
  return createHash('sha256').update(input).digest('hex')
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data).digest()
}

function getSigningKey(secret: string, yyyymmdd: string): Buffer {
  const kDate = hmac(`AWS4${secret}`, yyyymmdd)
  const kRegion = hmac(kDate, 'auto')
  const kService = hmac(kRegion, 's3')
  return hmac(kService, 'aws4_request')
}

async function r2Request(method: 'PUT' | 'GET', key: string, body?: Buffer, contentType?: string): Promise<Response> {
  const config = getR2Config()
  if (!config) throw new Error('R2 is not configured')

  const now = new Date()
  const amzDate = toAmzDate(now)
  const dateStamp = amzDate.slice(0, 8)

  const canonicalUri = resolveBucketPath(config, key)
  const host = config.endpoint.host
  const payloadHash = body ? sha256Hex(body) : EMPTY_SHA256

  const headers: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  }
  if (contentType) headers['content-type'] = contentType

  const signedHeaderKeys = Object.keys(headers).sort()
  const canonicalHeaders = signedHeaderKeys.map((k) => `${k}:${headers[k]}\n`).join('')
  const signedHeaders = signedHeaderKeys.join(';')

  const canonicalRequest = [
    method,
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n')

  const credentialScope = `${dateStamp}/auto/s3/aws4_request`
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n')

  const signingKey = getSigningKey(config.secretAccessKey, dateStamp)
  const signature = createHmac('sha256', signingKey).update(stringToSign).digest('hex')

  const authorization = `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`

  const requestHeaders = new Headers({
    Authorization: authorization,
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
  })
  if (contentType) requestHeaders.set('Content-Type', contentType)

  return fetch(`${config.endpoint.origin}${canonicalUri}`, {
    method,
    headers: requestHeaders,
    body,
  })
}

async function r2ListByPrefix(prefix: string): Promise<string[]> {
  const config = getR2Config()
  if (!config) throw new Error('R2 is not configured')

  const now = new Date()
  const amzDate = toAmzDate(now)
  const dateStamp = amzDate.slice(0, 8)
  const host = config.endpoint.host

  const canonicalUri = resolveListPath(config)
  const query = `list-type=2&prefix=${encodeURIComponent(prefix)}`

  const headers: Record<string, string> = {
    host,
    'x-amz-content-sha256': EMPTY_SHA256,
    'x-amz-date': amzDate,
  }

  const signedHeaderKeys = Object.keys(headers).sort()
  const canonicalHeaders = signedHeaderKeys.map((k) => `${k}:${headers[k]}\n`).join('')
  const signedHeaders = signedHeaderKeys.join(';')

  const canonicalRequest = [
    'GET',
    canonicalUri,
    query,
    canonicalHeaders,
    signedHeaders,
    EMPTY_SHA256,
  ].join('\n')

  const credentialScope = `${dateStamp}/auto/s3/aws4_request`
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n')

  const signingKey = getSigningKey(config.secretAccessKey, dateStamp)
  const signature = createHmac('sha256', signingKey).update(stringToSign).digest('hex')
  const authorization = `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`

  const res = await fetch(`${config.endpoint.origin}${canonicalUri}?${query}`, {
    method: 'GET',
    headers: {
      Authorization: authorization,
      'x-amz-date': amzDate,
      'x-amz-content-sha256': EMPTY_SHA256,
    },
  })

  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    throw new Error(`R2 list failed for prefix "${prefix}": ${res.status} ${errorText}`)
  }
  const xml = await res.text()
  const matches = [...xml.matchAll(/<Key>(.*?)<\/Key>/g)]
  return matches.map((m) => m[1])
}

function getPublicUrl(key: string): string {
  const config = getR2Config()
  if (config?.publicDomain) return `${config.publicDomain}/${key}`
  if (config) return `${config.endpoint.origin}${resolveBucketPath(config, key)}`
  return ''
}

export function isR2Enabled(): boolean {
  return Boolean(getR2Config())
}

export async function uploadObject(
  key: string,
  data: ArrayBuffer | Uint8Array | Buffer | string | Blob,
  contentType: string
): Promise<{ url: string }> {
  const r2 = getR2Config()

  let body: Buffer
  if (typeof data === 'string') body = Buffer.from(data)
  else if (data instanceof ArrayBuffer) body = Buffer.from(data)
  else if (Buffer.isBuffer(data)) body = data
  else if (data instanceof Uint8Array) body = Buffer.from(data)
  else body = Buffer.from(await data.arrayBuffer())

  if (!r2) {
    if (!hasVercelBlobToken()) {
      const targetPath = resolveLocalStoragePath(key)
      await mkdir(path.dirname(targetPath), { recursive: true })
      await writeFile(targetPath, body)
      if (contentType.startsWith('image/')) {
        return { url: `data:${contentType};base64,${body.toString('base64')}` }
      }
      return { url: `local://${key}` }
    }

    const isJson = contentType === 'application/json'
    const blob = await put(key, body, {
      access: 'public',
      contentType,
      ...(isJson ? { addRandomSuffix: false, cacheControlMaxAge: 0 } : {}),
    })
    return { url: blob.url }
  }

  const res = await r2Request('PUT', key, body, contentType)
  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    throw new Error(`R2 upload failed: ${res.status} ${errorText}`)
  }

  return { url: getPublicUrl(key) }
}

/**
 * Reads a JSON object from storage. Returns null only when the object does not
 * exist; any other failure (network, auth, malformed body) throws so callers can
 * tell "nothing stored yet" apart from "storage is unavailable".
 */
export async function readJsonObject<T>(key: string): Promise<T | null> {
  if (!key || !key.trim()) return null

  if (!getR2Config()) {
    if (!hasVercelBlobToken()) {
      const targetPath = resolveLocalStoragePath(key)
      try {
        const raw = await readFile(targetPath, 'utf8')
        return JSON.parse(raw) as T
      } catch (err) {
        if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return null
        throw err
      }
    }

    const searchPrefix = key.endsWith('.json') ? key.slice(0, -5) : key
    const { blobs } = await list({ prefix: searchPrefix })
    const matching = blobs
      .filter((blob) => matchesExactJsonBlobKey(blob.pathname, key))
      .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())

    if (matching.length === 0) return null
    const res = await fetch(matching[0].url, { cache: 'no-store' })
    if (res.status === 404) return null
    if (!res.ok) {
      throw new Error(`Blob read failed for "${key}": ${res.status}`)
    }
    return res.json() as Promise<T>
  }

  const res = await r2Request('GET', key)
  if (res.status === 404) return null
  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    throw new Error(`R2 read failed for "${key}": ${res.status} ${errorText}`)
  }
  return res.json() as Promise<T>
}

export async function listObjectKeys(prefix: string): Promise<string[]> {
  if (!getR2Config()) {
    if (!hasVercelBlobToken()) {
      const dir = resolveLocalStoragePath(prefix)
      try {
        const entries = await readdir(dir)
        return entries.map((entry) => `${prefix.replace(/\/$/, '')}/${entry}`)
      } catch (err) {
        if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return []
        throw err
      }
    }

    const { blobs } = await list({ prefix })
    return blobs.map((b) => b.pathname)
  }
  return r2ListByPrefix(prefix)
}
