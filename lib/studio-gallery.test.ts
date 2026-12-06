import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildFallbackImageUrl,
  dedupeAndSortMedia,
  getScopedGalleryStorageKey,
  isSafeSessionId,
  matchesExactJsonBlobKey,
} from './studio-gallery'
import type { GeneratedMedia } from './types'

test('isSafeSessionId accepts valid session ids and rejects traversal or empty ids', () => {
  assert.equal(isSafeSessionId('a1b2c3d4e5f6'), true)
  assert.equal(isSafeSessionId('v2_9f8e7d6c5b4a'), true)
  assert.equal(isSafeSessionId('sess-1'), true)
  assert.equal(isSafeSessionId(''), false)
  assert.equal(isSafeSessionId('   '), false)
  assert.equal(isSafeSessionId('../other'), false)
  assert.equal(isSafeSessionId('foo/bar'), false)
  assert.equal(isSafeSessionId('ab'), false)
})

test('getScopedGalleryStorageKey isolates sessions to unique localStorage keys', () => {
  const keyA = getScopedGalleryStorageKey('session_alpha_1234')
  const keyB = getScopedGalleryStorageKey('session_beta_5678')
  assert.ok(keyA)
  assert.ok(keyB)
  assert.notEqual(keyA, keyB)
  assert.equal(getScopedGalleryStorageKey('../escape'), null)
})

test('buildFallbackImageUrl proxies external http(s) images and skips local/data/already-proxied urls', () => {
  assert.equal(
    buildFallbackImageUrl('https://cdn.example.com/pic.png'),
    '/api/download-image?url=https%3A%2F%2Fcdn.example.com%2Fpic.png'
  )
  assert.equal(buildFallbackImageUrl('/api/download-image?url=abc'), null)
  assert.equal(buildFallbackImageUrl('data:image/png;base64,AAA'), null)
  assert.equal(buildFallbackImageUrl('blob:https://example.com/123'), null)
  assert.equal(buildFallbackImageUrl('/images/local.jpg'), null)
  assert.equal(buildFallbackImageUrl(''), null)
})

test('matchesExactJsonBlobKey prevents cross-session prefix collisions', () => {
  const key = 'pictura/galleries/sess_1234.json'
  assert.equal(matchesExactJsonBlobKey('pictura/galleries/sess_1234.json', key), true)
  assert.equal(matchesExactJsonBlobKey('pictura/galleries/sess_1234-AbCd1234.json', key), true)
  assert.equal(matchesExactJsonBlobKey('pictura/galleries/sess_12345.json', key), false)
  assert.equal(matchesExactJsonBlobKey('pictura/galleries/other_user.json', key), false)
})

test('dedupeAndSortMedia removes duplicates and orders newest first', () => {
  const items: GeneratedMedia[] = [
    {
      url: 'https://cdn.example.com/1.png',
      prompt: 'old mountain',
      type: 'text-to-image',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      url: 'https://cdn.example.com/2.png',
      prompt: 'new sunset',
      type: 'text-to-image',
      createdAt: '2026-06-01T00:00:00.000Z',
    },
    {
      url: 'https://cdn.example.com/1.png',
      prompt: '  old mountain  ',
      type: 'text-to-image',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ]

  const result = dedupeAndSortMedia(items)
  assert.equal(result.length, 2)
  assert.equal(result[0].url, 'https://cdn.example.com/2.png')
  assert.equal(result[1].url, 'https://cdn.example.com/1.png')
})
