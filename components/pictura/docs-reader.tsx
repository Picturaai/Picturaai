'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Code2, Copy, FileJson, KeyRound, Menu, Search, Terminal, X } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { PicturaLogo } from '@/components/pictura/pictura-logo'
import { DOC_ENDPOINTS, DOC_GUIDES, endpointExample, findDocs, type DocProperty } from '@/lib/docs-content'
import './docs-reader.css'

function CodeBlock({ examples, label = 'Request example' }: { examples: { label: string; code: string }[]; label?: string }) {
  const [language, setLanguage] = useState(examples[0].label)
  const [message, setMessage] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  const current = examples.find(example => example.label === language) ?? examples[0]
  async function copy() {
    try {
      await navigator.clipboard.writeText(current.code)
      setMessage('Copied')
    } catch { setMessage('Copy failed. Select the code to copy it.') }
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setMessage(''), 2400)
  }
  return <div className="docs-code">
    <div className="docs-code-label"><Terminal size={14} />{label}<span>Example only</span></div>
    <Tabs value={current.label} onValueChange={setLanguage}>
      <div className="docs-code-toolbar">
        <TabsList aria-label="Example language" className="docs-code-tabs">
          {examples.map(example => <TabsTrigger key={example.label} value={example.label}>{example.label}</TabsTrigger>)}
        </TabsList>
        <button type="button" className="docs-copy" onClick={copy} aria-label={`Copy ${label.toLowerCase()}`}>{message === 'Copied' ? <Check size={15} /> : <Copy size={15} />}<span>{message === 'Copied' ? 'Copied' : 'Copy'}</span></button>
      </div>
      {examples.map(example => <TabsContent key={example.label} value={example.label} className="m-0"><pre tabIndex={0} aria-label={`${example.label} ${label.toLowerCase()}`}><code>{example.code.split('\n').map((line, i) => <span className="docs-code-line" key={i}><span aria-hidden="true" className="docs-line-number">{i + 1}</span><span>{(line || ' ').split(/("[^"]*"|'[^']*'|`[^`]*`)/g).map((part, index) => <span className={/^["'`]/.test(part) ? 'docs-code-string' : undefined} key={index}>{part}</span>)}</span>{'\n'}</span>)}</code></pre></TabsContent>)}
    </Tabs>
    <span role="status" className="sr-only">{message}</span>
  </div>
}

function PropertyList({ properties, required = [] }: { properties: Record<string, DocProperty>; required?: string[] }) {
  return <dl className="docs-properties">{Object.entries(properties).map(([name, property]) => <div key={name}>
    <dt><code>{name}</code><span>{property.format === 'binary' ? 'file' : property.type}{property.type === 'array' ? ` of ${property.items?.type ?? 'values'}s` : ''}</span>{required.includes(name) && <em>required</em>}</dt>
    <dd>{property.description && <p>{property.description}</p>}{property.enum && <p>One of {property.enum.map(value => <code key={value}>{value}</code>)}</p>}
      {property.default !== undefined && <p>Default: <code>{String(property.default)}</code></p>}
      {property.maxLength && <p>Maximum {property.maxLength.toLocaleString()} characters.</p>}
      {property.minimum !== undefined && <p>Range: {property.minimum}–{property.maximum}.</p>}
    </dd>
  </div>)}</dl>
}

export function DocsReader({ initialPage = 'introduction' }: { initialPage?: string }) {
  const [pageId, setPageId] = useState(initialPage)
  const [query, setQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const allPages = [...DOC_GUIDES.map(page => ({ ...page, method: '' })), ...DOC_ENDPOINTS.map(endpoint => ({ id: endpoint.id, title: endpoint.operation.summary, description: endpoint.operation.description, method: endpoint.method }))]
  const currentIndex = allPages.findIndex(page => page.id === pageId)
  const currentPage = allPages[currentIndex] ?? allPages[0]
  const endpoint = DOC_ENDPOINTS.find(item => item.id === currentPage.id)
  const schemaEntry = endpoint && Object.entries(endpoint.operation.requestBody.content)[0]
  const results = findDocs(query)
  const toc = endpoint ? ['Overview', 'Authentication', 'Request body', 'Request example', 'Response'] : currentPage.id === 'quickstart' ? ['Create an API key', 'Send a request', 'Read the response'] : currentPage.id === 'errors' ? ['Error format', 'Status codes'] : currentPage.id === 'authentication' ? ['API keys', 'Developer sessions', 'Video sessions'] : ['Build with Pictura', 'Choose your next step', 'API conventions']
  const anchor = (title: string) => title.toLowerCase().replaceAll(' ', '-')

  useEffect(() => {
    const sync = () => {
      const requested = new URLSearchParams(window.location.search).get('page')
      const legacy = window.location.hash === '#quick-start' ? 'quickstart' : window.location.hash === '#endpoints' ? 'image' : undefined
      const allowed = [...DOC_GUIDES, ...DOC_ENDPOINTS].some(page => page.id === requested)
      setPageId(allowed ? requested! : legacy ?? initialPage)
    }
    sync()
    window.addEventListener('popstate', sync)
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (window.innerWidth < 1024) setMobileOpen(true)
        else searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => { window.removeEventListener('popstate', sync); window.removeEventListener('keydown', shortcut) }
  }, [initialPage])

  function navigate(id: string) {
    const url = new URL(window.location.href)
    url.searchParams.set('page', id)
    url.hash = ''
    window.history.pushState(null, '', url)
    setPageId(id); setQuery(''); setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
    // Wait for the new heading and Radix's closing focus restoration.
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }))
  }
  function pageLink(id: string, title: string, method?: string) {
    return <a key={id} href={`?page=${id}`} onClick={event => { event.preventDefault(); navigate(id) }} aria-current={pageId === id ? 'page' : undefined}><span>{title}</span>{method && <b className="docs-method">{method}</b>}</a>
  }
  const navigation = <div className="docs-navigation">
    <label className="docs-search"><Search size={16} /><input ref={searchRef} aria-label="Search documentation" placeholder="Search docs…" value={query} onChange={event => setQuery(event.target.value)} />{query ? <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14} /></button> : <kbd>⌘ K</kbd>}</label>
    {query ? <nav aria-label="Search results"><p className="docs-nav-label" role="status">{results.length} result{results.length === 1 ? '' : 's'}</p>{results.map(result => pageLink(result.id, result.title))}{!results.length && <p className="docs-empty">No matches. Try “voice”, “prompt” or “authentication”.</p>}</nav> : <nav aria-label="Documentation">
      <p className="docs-nav-label">Get started</p>{DOC_GUIDES.map(page => pageLink(page.id, page.title))}
      <p className="docs-nav-label">Image API</p>{DOC_ENDPOINTS.filter(item => item.path.startsWith('/api/v1/')).map(item => pageLink(item.id, item.operation.summary, item.method))}
      <p className="docs-nav-label">Studio endpoints</p>{DOC_ENDPOINTS.filter(item => !item.path.startsWith('/api/v1/')).map(item => pageLink(item.id, item.operation.summary, item.method))}
    </nav>}
    <div className="docs-nav-bottom"><a href="/api/docs/openapi" target="_blank" rel="noreferrer"><FileJson size={16} /><span>OpenAPI specification</span><ArrowDown size={14} /></a><Link href="/models"><Code2 size={16} />Explore models<ArrowRight size={14} /></Link></div>
  </div>
  const quickstartEndpoint = DOC_ENDPOINTS[0]
  return <div className="docs-reader">
    <a className="docs-skip" href="#docs-content">Skip to content</a>
    <header className="docs-header"><Link href="/" aria-label="Pictura home"><PicturaLogo size="sm" /></Link><span className="docs-header-divider" /><Link href="/docs" className="docs-header-title">Documentation</Link><span className="docs-header-spacer" /><Link href="/developers/playground" className="docs-playground-link">Playground</Link><Link href="/developers/dashboard?tab=api-keys" className="docs-key-link">Get API key<ArrowRight size={14} /></Link></header>
    <div className="docs-mobile-bar"><Sheet open={mobileOpen} onOpenChange={setMobileOpen}><SheetTrigger asChild><button><Menu size={18} />Browse docs<ChevronRight size={14} /></button></SheetTrigger><SheetContent side="left" className="docs-sheet"><SheetHeader><SheetTitle>Documentation</SheetTitle><SheetDescription>Guides and endpoint reference</SheetDescription></SheetHeader>{navigation}</SheetContent></Sheet><span>{endpoint ? 'API reference' : 'Get started'}</span></div>
    <div className="docs-layout"><aside className="docs-sidebar">{navigation}</aside>
      <main id="docs-content" tabIndex={-1} className="docs-main">
        <div className="docs-breadcrumb"><BookOpen size={14} />{endpoint ? 'API reference' : 'Get started'}<ChevronRight size={13} /><span>{currentPage.title}</span></div>
        <div className="docs-page-heading"><p className="docs-eyebrow">{endpoint ? (endpoint.path.startsWith('/api/v1/') ? 'Developer API' : 'Studio reference') : 'Pictura developers'}</p><h1 ref={headingRef} tabIndex={-1}>{currentPage.title}</h1><p>{currentPage.description}</p></div>
        <details className="docs-mobile-toc"><summary>On this page</summary><nav>{toc.map(title => <a key={title} href={`#${anchor(title)}`}>{title}</a>)}</nav></details>
        {endpoint && schemaEntry ? <>
          <section id="overview"><div className="docs-endpoint"><b className="docs-method">{endpoint.method}</b><code>{endpoint.path}</code></div><p className="docs-base-url">Base URL <code>https://picturaai.sbs</code></p></section>
          <section id="authentication"><h2>Authentication</h2><div className="docs-note"><KeyRound size={18} /><div>{endpoint.path.startsWith('/api/v1/') ? <><strong>Bearer API key</strong><p>Send your developer API key in the Authorization header. Keep it on your server.</p></> : endpoint.path.startsWith('/api/voice/') ? <><strong>Developer session required</strong><p>These studio routes use a signed-in developer session (pictura_session cookie or a Bearer session token), not a pic_ API key.</p></> : <><strong>Browser session & daily limits</strong><p>This studio route uses a browser session and daily video allowance, not developer API-key billing.</p></>}</div></div></section>
          <section id="request-body"><h2>Request body<span className="docs-heading-meta">{schemaEntry[0]}</span></h2><PropertyList properties={schemaEntry[1].schema.properties} required={schemaEntry[1].schema.required} /></section>
          <section id="request-example"><h2>Request example</h2>{endpoint.path.startsWith('/api/voice/') && <p>Set PICTURA_SESSION to your own valid developer session token. Treat it as a secret. For interactive use, sign in to <Link href="/voice">Voice Studio</Link>.</p>}<CodeBlock key={endpoint.id} examples={endpointExample(endpoint)} /></section>
          <section id="response"><h2>Response</h2>{Object.entries(endpoint.operation.responses).map(([status, response]) => <div key={status}><p><b className="docs-status">{status}</b>{response.description}</p>{response.content?.['application/json']?.schema.properties && <PropertyList properties={response.content['application/json'].schema.properties} />}</div>)}</section>
        </> : currentPage.id === 'quickstart' ? <>
          <section id="create-an-api-key"><h2><span className="docs-step">1</span>Create an API key</h2><p>Sign in to your developer account, open API Keys and create a key. Store it in a server-side environment variable named <code>PICTURA_API_KEY</code>.</p><Link className="docs-inline-action" href="/developers/dashboard?tab=api-keys"><KeyRound size={15} />Open API Keys<ArrowRight size={15} /></Link></section>
          <section id="send-a-request"><h2><span className="docs-step">2</span>Send a request</h2><p>Generate an image with <code>POST /api/v1/generate</code>. Choose your language and copy the example below. Successful generation uses credits.</p><CodeBlock examples={endpointExample(quickstartEndpoint)} /></section>
          <section id="read-the-response"><h2><span className="docs-step">3</span>Read the response</h2><p>A successful JSON response includes the image <code>url</code>, <code>model</code>, dimensions and credit balance. Check the HTTP status before reading the output.</p><a className="docs-inline-action" href="?page=image" onClick={event => { event.preventDefault(); navigate('image') }}>Full image reference<ArrowRight size={15} /></a></section>
        </> : currentPage.id === 'authentication' ? <>
          <section id="api-keys"><h2>API keys</h2><p>The image and batch endpoints under <code>/api/v1/</code> require an active developer API key. Pass it as <code>Authorization: Bearer pic_…</code>.</p><CodeBlock label="Authorization header" examples={[{ label: 'HTTP', code: 'Authorization: Bearer YOUR_PICTURA_API_KEY' }]} /><div className="docs-note"><KeyRound size={18} /><p>Keep API keys in server-side environment variables. Never ship a key in browser code or commit it to source control.</p></div></section>
          <section id="developer-sessions"><h2>Developer sessions</h2><p>Voice synthesis, cloning and transcription require a valid signed-in developer session. They accept the <code>pictura_session</code> cookie or a Bearer developer session token. A developer API key is not a session token.</p><Link className="docs-inline-action" href="/developers/login">Sign in<ArrowRight size={15} /></Link></section>
          <section id="video-sessions"><h2>Video sessions</h2><p>The studio video route uses a browser session and daily rate limits. It does not authenticate developer API keys. Its accepted fields are listed in the video reference.</p></section>
        </> : currentPage.id === 'errors' ? <>
          <section id="error-format"><h2>Error format</h2><p>The v1 image and batch routes return JSON with an <code>error</code> message and a machine-readable <code>code</code>. Studio routes use their own error payloads; do not assume the v1 envelope on voice or video responses.</p><CodeBlock label="Error response shape" examples={[{ label: 'JSON', code: '{\n  "success": false,\n  "error": "Invalid or inactive API key",\n  "code": "invalid_key"\n}' }]} /></section>
          <section id="status-codes"><h2>Status codes</h2><div className="docs-table-wrap"><table><thead><tr><th>Status</th><th>What to do</th></tr></thead><tbody>{[['400', 'Check required fields, prompt length, dimensions and upload format.'], ['401', 'Check your API key, or sign in again for studio routes.'], ['402', 'Check the returned error. Developer credit balance and upstream voice credits are separate.'], ['429', 'Wait for the cooldown indicated by the route, then retry with backoff.'], ['500 / 502 / 503', 'A server, provider or configuration error occurred. Retry transient failures with backoff.']].map(([status, text]) => <tr key={status}><td><code>{status}</code></td><td>{text}</td></tr>)}</tbody></table></div></section>
        </> : <>
          <section id="build-with-pictura"><div className="docs-intro-lead"><div className="docs-intro-icon"><Terminal size={23} /></div><h2>Your first request starts here.</h2><p>Connect your app to image generation, or explore the endpoints behind Pictura’s creative studios.</p><a className="docs-primary-action" href="?page=quickstart" onClick={event => { event.preventDefault(); navigate('quickstart') }}>Follow the quickstart<ArrowRight size={16} /></a></div></section>
          <section id="choose-your-next-step"><h2>Choose your next step</h2><div className="docs-paths">{[{ title: 'Generate images', text: 'Prompts, models and image dimensions.', id: 'image', icon: Code2 }, { title: 'Work with voice', text: 'Speech, cloning and transcription.', id: 'tts', icon: Terminal }, { title: 'Understand authentication', text: 'Know which credential each route needs.', id: 'authentication', icon: KeyRound }].map(item => <a href={`?page=${item.id}`} onClick={event => { event.preventDefault(); navigate(item.id) }} key={item.id}><item.icon size={20} /><div><h3>{item.title}</h3><p>{item.text}</p></div><ArrowRight size={17} /></a>)}</div></section>
          <section id="api-conventions"><h2>API conventions</h2><p>Use <code>https://picturaai.sbs</code> as the production base URL. Image and batch requests use JSON. Voice uploads use multipart form data, and text-to-speech returns binary audio.</p><p>Each endpoint lists its own authentication and response format. Download the <a href="/api/docs/openapi">OpenAPI specification</a> for a machine-readable reference.</p></section>
        </>}
        <footer className="docs-page-footer"><span>Need to experiment?</span><Link href="/developers/playground">Open the playground<ArrowRight size={15} /></Link></footer>
        <nav className="docs-pagination" aria-label="Adjacent pages">{currentIndex > 0 ? <a href={`?page=${allPages[currentIndex - 1].id}`} onClick={event => { event.preventDefault(); navigate(allPages[currentIndex - 1].id) }}><ArrowLeft size={17} /><div><small>Previous</small><strong>{allPages[currentIndex - 1].title}</strong></div></a> : <span />}{currentIndex < allPages.length - 1 && <a href={`?page=${allPages[currentIndex + 1].id}`} onClick={event => { event.preventDefault(); navigate(allPages[currentIndex + 1].id) }}><div><small>Next</small><strong>{allPages[currentIndex + 1].title}</strong></div><ArrowRight size={17} /></a>}</nav>
      </main>
      <aside className="docs-toc"><p>On this page</p><nav>{toc.map(title => <a key={title} href={`#${anchor(title)}`}>{title}</a>)}</nav><div><FileJson size={20} /><strong>Build with the spec</strong><p>Inspect request schemas and response fields.</p><a href="/api/docs/openapi">OpenAPI 3.1<ArrowRight size={14} /></a></div></aside>
    </div>
  </div>
}
