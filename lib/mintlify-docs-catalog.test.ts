import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import {
  MINTLIFY_DOC_PAGES,
  buildEndpointSnippets,
  filterMintlifyPages,
  getAdjacentPages,
  serializeDocPageToMarkdown,
} from './mintlify-docs-catalog'

test('docs/docs.json is valid Mintlify Pro config, matches all 17 pages, and contains zero third-party model branding', () => {
  const docsRoot = path.join(process.cwd(), 'docs')
  const configPath = path.join(docsRoot, 'docs.json')
  assert.equal(existsSync(configPath), true)

  const config = JSON.parse(readFileSync(configPath, 'utf-8'))
  assert.equal(config.$schema, 'https://mintlify.com/docs.json')
  assert.equal(config.theme, 'maple')
  assert.equal(config.colors.primary, '#C87941')
  assert.equal(config.api?.playground?.display, 'interactive')
  assert.equal(config.navigation?.tabs?.length, 4)

  const allPages: string[] = []
  for (const tab of config.navigation.tabs) {
    for (const group of tab.groups) {
      for (const page of group.pages) {
        allPages.push(page)
        const mdxFile = path.join(docsRoot, `${page}.mdx`)
        assert.equal(existsSync(mdxFile), true, `Missing MDX file: ${page}.mdx`)
        const mdxText = readFileSync(mdxFile, 'utf-8')
        assert.equal(
          /alibaba|qwen|dashscope|mintlify|fish audio/i.test(mdxText),
          false,
          `Disallowed brand reference in ${page}.mdx`
        )
      }
    }
  }
  assert.equal(allPages.length, MINTLIFY_DOC_PAGES.length)

  const openApiPath = path.join(docsRoot, config.api.openapi)
  assert.equal(existsSync(openApiPath), true)
  const openApiText = readFileSync(openApiPath, 'utf-8')
  assert.equal(/alibaba|qwen|dashscope|mintlify|fish audio/i.test(openApiText), false)

  const openApi = JSON.parse(openApiText)
  assert.equal(openApi.openapi, '3.1.0')
  assert.ok(openApi.paths['/api/v1/generate'])
  assert.ok(openApi.paths['/api/generate/video'])
  assert.ok(openApi.paths['/api/voice/tts'])
})

test('catalog copy contains zero Alibaba, Qwen, DashScope, Fish Audio, or Mintlify text', () => {
  const serialized = JSON.stringify(MINTLIFY_DOC_PAGES)
  assert.equal(/alibaba|qwen|dashscope|mintlify|fish audio/i.test(serialized), false)
  assert.ok(serialized.includes('pi-2.0-pro'))
  assert.ok(serialized.includes('pi-atelier'))
  assert.ok(serialized.includes('picturagen-v2.5'))
})

test('buildEndpointSnippets reflects live interactive playground values across languages', () => {
  const genPage = MINTLIFY_DOC_PAGES.find((p) => p.slug === 'api-reference/endpoint/generate')
  assert.ok(genPage?.playground)
  const snippets = buildEndpointSnippets(
    genPage.playground,
    { prompt: 'Neon Kyoto alley', model: 'pi-2.0-pro', size: '1280x720', style: 'editorial' },
    'pic_live_test'
  )
  assert.ok(snippets.curl.includes('pi-2.0-pro'))
  assert.ok(snippets.curl.includes('pic_live_test'))
  assert.ok(snippets.typescript.includes('Neon Kyoto alley'))
  assert.ok(snippets.python.includes('1280x720'))
  assert.ok(snippets.go.includes('/api/v1/generate'))
})

test('filterMintlifyPages, getAdjacentPages, and serializeDocPageToMarkdown work deterministically', () => {
  const videoMatches = filterMintlifyPages('/api/generate/video')
  assert.equal(videoMatches.length, 1)
  assert.equal(videoMatches[0].slug, 'api-reference/endpoint/video-generate')

  const allMatches = filterMintlifyPages('')
  assert.equal(allMatches.length, MINTLIFY_DOC_PAGES.length)

  const first = getAdjacentPages('index')
  assert.equal(first.prev, null)
  assert.equal(first.next?.slug, 'quickstart')

  const md = serializeDocPageToMarkdown(MINTLIFY_DOC_PAGES[0])
  assert.ok(md.startsWith('# Introduction'))
  assert.ok(md.includes('## Platform Overview'))
})
