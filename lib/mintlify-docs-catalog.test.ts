import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import {
  MINTLIFY_DOC_PAGES,
  filterMintlifyPages,
  getAdjacentPages,
  serializeDocPageToMarkdown,
} from './mintlify-docs-catalog'

test('docs/docs.json is valid Mintlify v2 config and every listed page exists as an .mdx file', () => {
  const docsRoot = path.join(process.cwd(), 'docs')
  const configPath = path.join(docsRoot, 'docs.json')
  assert.equal(existsSync(configPath), true)

  const config = JSON.parse(readFileSync(configPath, 'utf-8'))
  assert.equal(config.$schema, 'https://mintlify.com/docs.json')
  assert.equal(config.colors.primary, '#C87941')
  assert.ok(Array.isArray(config.navigation?.tabs))

  const allPages: string[] = []
  for (const tab of config.navigation.tabs) {
    for (const group of tab.groups) {
      for (const page of group.pages) {
        allPages.push(page)
        const mdxFile = path.join(docsRoot, `${page}.mdx`)
        assert.equal(existsSync(mdxFile), true, `Missing Mintlify MDX file: ${page}.mdx`)
      }
    }
  }
  assert.equal(allPages.length, MINTLIFY_DOC_PAGES.length)

  const openApiPath = path.join(docsRoot, config.api.openapi)
  assert.equal(existsSync(openApiPath), true)
  const openApi = JSON.parse(readFileSync(openApiPath, 'utf-8'))
  assert.equal(openApi.openapi, '3.1.0')
  assert.ok(openApi.paths['/api/v1/generate'])
  assert.ok(openApi.paths['/api/voice/tts'])
})

test('filterMintlifyPages matches titles, endpoints, and groups', () => {
  const voiceMatches = filterMintlifyPages('/api/voice/tts')
  assert.equal(voiceMatches.length, 1)
  assert.equal(voiceMatches[0].slug, 'api-reference/endpoint/voice-tts')

  const allMatches = filterMintlifyPages('')
  assert.equal(allMatches.length, MINTLIFY_DOC_PAGES.length)
})

test('getAdjacentPages and serializeDocPageToMarkdown work deterministically', () => {
  const first = getAdjacentPages('index')
  assert.equal(first.prev, null)
  assert.equal(first.next?.slug, 'quickstart')

  const md = serializeDocPageToMarkdown(MINTLIFY_DOC_PAGES[0])
  assert.ok(md.startsWith('# Introduction'))
  assert.ok(md.includes('## Platform Overview'))
})
