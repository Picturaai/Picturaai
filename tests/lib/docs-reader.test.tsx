import React from 'react'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync, existsSync } from 'node:fs'
import { DOC_ENDPOINTS, endpointExample, findDocs } from '@/lib/docs-content'
import { DocsReader } from '@/components/pictura/docs-reader'
import { ALLOWED_TTS_MODELS } from '@/lib/fish-audio'

describe('documentation source and navigation', () => {
  it('backs every documented operation with a real POST handler', () => {
    for (const endpoint of DOC_ENDPOINTS) {
      const route = `app${endpoint.path}/route.ts`
      expect(existsSync(route)).toBe(true)
      expect(readFileSync(route, 'utf8')).toContain('export async function POST')
    }
  })
  it('searches paths, field names and descriptions', () => {
    expect(findDocs('/api/voice/stt').map(p => p.id)).toEqual(['stt'])
    expect(findDocs('negative_prompt').map(p => p.id)).toEqual(['image'])
    expect(findDocs('nonsense-no-result')).toEqual([])
  })
  it('does not confuse API keys with developer studio sessions', () => {
    for (const endpoint of DOC_ENDPOINTS) {
      const examples = endpointExample(endpoint)
      if (endpoint.path.startsWith('/api/voice/')) {
        expect(examples[0].code).toContain('pictura_session=$PICTURA_SESSION')
        expect(examples[0].code).not.toContain('PICTURA_API_KEY')
      }
    }
    expect(endpointExample(DOC_ENDPOINTS[0])).toHaveLength(3)
  })
  it('does not document ignored video controls or invented response fields', () => {
    const operation = DOC_ENDPOINTS.find(p => p.id === 'video')!.operation
    const fields = operation.requestBody.content['application/json'].schema.properties
    expect(Object.keys(fields)).toEqual(['prompt', 'imageUrl', 'requestId', 'model'])
    expect(operation.responses['200'].content!['application/json'].schema.properties).not.toHaveProperty('fps')
    expect(DOC_ENDPOINTS.find(p => p.id === 'tts')!.operation.requestBody.content['application/json'].schema.properties.model.enum).toEqual([...ALLOWED_TTS_MODELS])
  })
  it('gives every page an accessible heading, navigation and anchored TOC', () => {
    const html = renderToStaticMarkup(<DocsReader />)
    expect(html).toContain('aria-label="Documentation"')
    expect(html).toContain('Skip to content')
    expect(html).toContain('id="build-with-pictura"')
    expect(html).toContain('href="#build-with-pictura"')
  })
  it('renders request tabs and truthful authentication for endpoints', () => {
    const image = renderToStaticMarkup(<DocsReader initialPage="image" />)
    expect(image).toContain('Example language')
    expect(image).toContain('Bearer API key')
    const voice = renderToStaticMarkup(<DocsReader initialPage="tts" />)
    expect(voice).toContain('Developer session required')
    expect(voice).toContain('not a pic_ API key')
  })
})
