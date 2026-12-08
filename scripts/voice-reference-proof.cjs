// Real app reference proof. Synthetic session; every API is intercepted; no paid calls.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const out = process.env.SHOTS || '/tmp/studio-proof/after'
fs.mkdirSync(out, { recursive: true })
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] })
  const checks = []
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 960 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/developers/auth/session') return route.fulfill({ json: {
        authenticated: true, developer: { id: 'fixture', name: 'Studio Creator', email: 'creator@example.com', credits: 9000 },
      } })
      if (path === '/api/voice/models') return route.fulfill({ json: { configured: true } })
      return route.fulfill({ status: 503, json: { error: 'Fixture: service unavailable' } })
    })
    await page.route(url => url.origin !== 'http://localhost:3000' && !/font/.test(url.host), route => route.abort())
    const shot = async name => {
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const measurement = await page.evaluate(() => {
        const visible = el => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0
        const nodes = [...document.querySelectorAll('.voice-studio,.voice-studio *,.voice-dialog,.voice-dialog *,.voice-player,.voice-player *,[data-sonner-toast],[data-sonner-toast] *')].filter(visible)
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          effects: nodes.filter(el => {
            const s = getComputedStyle(el)
            return s.boxShadow !== 'none' || s.textShadow !== 'none' || /gradient/.test(s.backgroundImage) || /drop-shadow/.test(s.filter)
          }).map(el => ({ tag: el.tagName, class: String(el.className).slice(0, 180), shadow: getComputedStyle(el).boxShadow })),
          rail: !!document.querySelector('aside') && getComputedStyle(document.querySelector('aside')).display !== 'none',
        }
      })
      checks.push({ name, width, ...measurement })
      await page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage: true })
    }
    const goto = async tab => {
      await page.goto(`http://localhost:3000/voice-studio?tab=${tab}`)
      await page.getByRole('button', { name: 'Open focused audio player', exact: true }).waitFor()
      // Omit Next's development-only launcher, never product UI.
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
    }
    const nav = async name => {
      let scope
      if (width < 1024) {
        await page.getByRole('button', { name: 'Open workspace navigation', exact: true }).click()
        scope = page.getByRole('dialog', { name: 'Workspace navigation' })
      } else scope = page.locator('aside')
      await scope.getByRole('button', { name, exact: true }).click()
    }
    await goto('tts'); await shot('tts')
    await page.goto('http://localhost:3000/voice?tab=tts')
    await page.locator('#tts-script-textarea').waitFor()
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
    await shot('voice-route')
    await page.getByRole('button', { name: 'Insert a performance tag', exact: true }).click()
    await page.getByRole('button', { name: 'How tags work' }).click()
    await shot('tts-guide'); await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Open TTS settings and audio controls', exact: true }).click()
    await shot('tts-settings'); await page.keyboard.press('Escape')
    await nav('Create Voice'); await shot('create-voice')
    await page.getByRole('button', { name: /Instant Voice Clone/ }).click()
    await shot('instant-clone')
    await goto('audiobooks'); await shot('audiobooks')
    await page.getByRole('button', { name: /Open .* in Story Studio/ }).first().click()
    await shot('story-editor')
    await goto('image-video'); await shot('image-video')
    await page.getByRole('textbox', { name: 'Visual prompt' }).fill('A cinematic Lagos street scene, warm copper light, editorial framing.')
    await page.getByRole('button', { name: 'Image refs', exact: true }).click()
    await shot('image-references')
    await goto('billing'); await shot('billing')
    await goto('voices'); await shot('voices')
    await goto('history'); await shot('history')
    await page.getByRole('button', { name: /^More actions for/ }).first().click()
    await shot('history-actions'); await page.keyboard.press('Escape')
    if (width < 1024) {
      await page.getByRole('button', { name: 'Open workspace navigation', exact: true }).click()
      await page.getByRole('dialog', { name: 'Workspace navigation' }).getByRole('button', { name: 'More tools', exact: true }).click()
    } else await page.locator('aside').getByRole('button', { name: 'More tools', exact: true }).click()
    await shot('navigation')
    const switcher = page.locator(width < 1024 ? '[role=dialog] .voice-mode-switcher' : 'aside .voice-mode-switcher')
    await switcher.locator('summary').click()
    await switcher.getByRole('link', { name: 'Developer platform' }).waitFor()
    await switcher.getByRole('button', { name: 'Creative studio' }).click()
    assert.equal(await switcher.getAttribute('open'), null)
    await goto('history')
    await page.getByRole('button', { name: 'Open focused audio player', exact: true }).click()
    await shot('audio-player')
    await page.close()
  }
  fs.writeFileSync(`${out}/checks.json`, JSON.stringify(checks, null, 2))
  await browser.close()
  if (process.env.CHECK_FLAT === '1') {
    for (const check of checks) {
      assert.equal(check.overflow, false, `${check.name} ${check.width}: overflow`)
      assert.deepEqual(check.effects, [], `${check.name} ${check.width}: effects`)
      assert.equal(check.rail, check.width >= 1024, 'Desktop rail breakpoint')
    }
  }
  console.log(`Captured ${checks.length} states at 1440/390; ${checks.filter(c => c.effects.length).length} states with effects, ${checks.filter(c => c.overflow).length} overflow`)
})().catch(error => { console.error(error); process.exit(1) })
