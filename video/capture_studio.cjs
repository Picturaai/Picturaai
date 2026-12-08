// Worker-only browser proof. Synthetic session fixture; every API is intercepted.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const fs = require('node:fs')
const out = process.env.SHOTS || '/tmp/shots'
fs.mkdirSync(out, { recursive: true })
const only = process.env.ONLY ? process.env.ONLY.split(',') : null
const DRAFTS = JSON.stringify([{ id: 'draft-fixture', title: 'Ada Narration', description: 'Warm Lagos storyteller', updatedAt: Date.UTC(2026, 11, 8, 12) }])
;(async () => {
  const browser = await chromium.launch({ ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {}), args: ['--no-sandbox'] })
  const checks = []
  const configs = [
    { name: 'm', viewport: { width: 393, height: 680 }, scale: 1.75 },
    { name: 'd', viewport: { width: 1440, height: 900 }, scale: 1 },
  ]
  for (const cfg of configs) {
    const width = cfg.viewport.width
    const ctx = await browser.newContext({ viewport: cfg.viewport, deviceScaleFactor: cfg.scale, reducedMotion: 'reduce' })
    await ctx.addInitScript(drafts => { try { localStorage.setItem('pictura_voice_clone_drafts', drafts) } catch {} }, DRAFTS)
    const page = await ctx.newPage()
    let holdSession = false
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/developers/auth/session') {
        if (holdSession) return // never answers: the route loader stays up
        return route.fulfill({ json: { authenticated: true, developer: { id: 'fixture', name: 'Studio Creator', email: 'creator@example.com', credits: 9000 } } })
      }
      if (path === '/api/voice/models') return route.fulfill({ json: { configured: true } })
      return route.fulfill({ status: 503, json: { error: 'Fixture: service unavailable' } })
    })
    await page.route(url => url.origin !== 'http://localhost:3000' && !/font/.test(url.host), route => route.abort())
    const want = n => !only || only.includes(n)
    const shot = async (name, full = false) => {
      await page.mouse.move(1, 1)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(250)
      const m = await page.evaluate(() => {
        const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
        const nodes = [...document.querySelectorAll('.voice-studio *,.voice-dialog,.voice-dialog *,.voice-player *,.voice-route-loader *')].filter(visible)
        const small = nodes.filter(el => el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 13)
          .map(el => `${el.tagName}.${String(el.className).slice(0, 40)} ${getComputedStyle(el).fontSize} "${el.textContent.trim().slice(0, 24)}"`)
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          effects: nodes.filter(el => { const s = getComputedStyle(el); return s.boxShadow !== 'none' || s.textShadow !== 'none' || /gradient/.test(s.backgroundImage) || /drop-shadow/.test(s.filter) }).map(el => el.tagName + '.' + String(el.className).slice(0, 60)),
          small: small.slice(0, 12),
        }
      })
      checks.push({ name, width, ...m })
      await page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage: full })
    }
    const goto = async (tab) => {
      await page.goto(`http://localhost:3000/voice-studio${tab ? `?tab=${tab}` : ''}`)
      await page.getByRole('button', { name: 'Open focused audio player', exact: true }).waitFor()
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; } [data-sonner-toaster] { display: none !important; }' })
    }
    const nav = async name => {
      let scope
      if (width < 1024) {
        await page.getByRole('button', { name: 'Open workspace navigation', exact: true }).click()
        scope = page.getByRole('dialog', { name: 'Workspace navigation' })
      } else scope = page.locator('aside')
      await scope.getByRole('button', { name, exact: true }).click()
    }
    if (want('loader')) {
      holdSession = true
      await page.goto('http://localhost:3000/voice-studio')
      await page.locator('.voice-route-loader').first().waitFor(); await page.waitForTimeout(800)
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
      await shot('loader')
      holdSession = false
    }
    if (want('home')) { await goto(''); await shot('home'); await shot('home-full', true)
      await page.evaluate(() => window.scrollTo(0, document.querySelector('.voice-promo').getBoundingClientRect().top + scrollY - 90)); await shot('home-promo')
      await page.evaluate(() => window.scrollTo(0, document.querySelector('.voice-empty-stack').getBoundingClientRect().top + scrollY - 140)); await shot('home-projects') }
    if (want('tts')) {
      await goto('tts'); await shot('tts')
      await page.getByRole('button', { name: 'Open TTS settings and audio controls', exact: true }).click()
      await page.waitForTimeout(250); await shot('tts-settings'); await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Insert a performance tag', exact: true }).click()
      await shot('tts-tags')
      await page.getByRole('button', { name: 'How tags work' }).click()
      await shot('tts-guide'); await page.keyboard.press('Escape')
      // Typing proof: a tag typed by hand becomes a chip.
      const ed = page.locator('#tts-script-textarea')
      await ed.click(); await page.keyboard.press('Control+End'); await page.keyboard.type(' [laughing] Fine.')
      checks.push({ name: 'typed-chip', width, chips: await ed.locator('[data-tag-chip]').count(), text: (await ed.textContent()).slice(-24) })
    }
    if (want('create')) { await goto('tts'); await nav('Create Voice'); await shot('create-voice'); await shot('create-voice-full', true)
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await shot('create-voice-end') }
    if (want('story')) {
      await goto('audiobooks'); await shot('audiobooks')
      await page.getByRole('button', { name: /Open .* in Story Studio/ }).first().click()
      await page.waitForTimeout(200); await shot('story-editor'); await shot('story-editor-full', true)
    }
    if (want('history')) {
      await goto('history'); await shot('history')
      await page.getByRole('button', { name: /^More actions for/ }).first().click()
      await shot('history-actions'); await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Open focused audio player', exact: true }).click()
      await shot('audio-player'); await page.keyboard.press('Escape')
    }
    if (want('other')) {
      await goto('image-video'); await shot('image-video')
      await goto('billing'); await shot('billing')
      await goto('voices'); await shot('voices')
      await goto('tts')
      if (width < 1024) {
        await page.getByRole('button', { name: 'Open workspace navigation', exact: true }).click()
        await page.getByRole('dialog', { name: 'Workspace navigation' }).getByRole('button', { name: 'More tools', exact: true }).click()
      } else await page.locator('aside').getByRole('button', { name: 'More tools', exact: true }).click()
      await shot('navigation')
    }
    await ctx.close()
  }
  fs.writeFileSync(`${out}/checks.json`, JSON.stringify(checks, null, 2))
  await browser.close()
  console.log(JSON.stringify(checks.map(c => ({ n: c.name, w: c.width, o: c.overflow, e: c.effects && c.effects.length, s: c.small && c.small.length, chips: c.chips, t: c.text }))))
})().catch(error => { console.error(error); process.exit(1) })
