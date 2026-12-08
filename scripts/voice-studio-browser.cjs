// Run against a local dev server with Playwright available on NODE_PATH.
// Synthetic session only. All generation calls are intercepted; no paid API use.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { auditMobile } = require('./voice-mobile-audit.cjs')
const base = process.env.BASE_URL || 'http://localhost:3000'

;(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] })
  await auditMobile(browser, base)
  const checks = []
  for (const width of [320, 360, 390, 430, 768]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    // Next's development-only launcher sits over the bottom-left corner; it is never product UI.
    const navigate = page.goto.bind(page)
    page.goto = async (...args) => {
      const response = await navigate(...args)
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
      return response
    }
    await page.route('**/api/developers/auth/session', route => route.fulfill({
      json: { authenticated: true, developer: { id: 'fixture', name: 'Studio Creator', email: 'creator@example.com', credits: 9000 } },
    }))
    await page.route('**/api/voice/models', route => route.fulfill({ json: { configured: true } }))
    let ttsBody
    await page.route('**/api/voice/tts', route => {
      ttsBody = route.request().postDataJSON()
      return route.fulfill({ status: 503, json: { error: 'Fixture: voice service unavailable' } })
    })
    await page.goto(`${base}/voice-studio?tab=tts`)
    await page.getByRole('heading', { name: 'Text to Speech', exact: true }).waitFor()
    // Tags render as chips inside the editor while typing; the value stays plain text.
    const editor = page.locator('#tts-script-textarea')
    await editor.click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('A story from Lagos.')
    assert.equal(await editor.locator('[data-tag-chip]').count(), 0)
    await page.keyboard.type(' [soft] Quietly.')
    assert.equal(await editor.locator('[data-tag-chip]').count(), 1)
    await page.getByRole('button', { name: 'Insert a performance tag', exact: true }).click()
    await page.getByRole('button', { name: '[pause]', exact: true }).click()
    assert.match(await editor.textContent(), /\[pause\]/)
    assert.equal(await editor.locator('[data-tag-chip]').count(), 2)

    const settingsButton = page.getByRole('button', { name: 'Open TTS settings and audio controls' })
    await settingsButton.click()
    const settings = page.getByRole('dialog', { name: 'Voice workspace settings and history' })
    await settings.waitFor()
    const speed = page.getByLabel('Speed', { exact: true })
    await speed.focus()
    await speed.press('ArrowRight')
    assert.equal(await speed.inputValue(), '1.1')
    const volume = page.getByLabel('Volume', { exact: true })
    await volume.focus()
    await volume.press('ArrowRight')
    assert.equal(await volume.inputValue(), '1')
    await page.getByRole('button', { name: 'wav', exact: true }).click()
    await page.getByRole('button', { name: 'Add another voice', exact: true }).click()
    // The library is nested over settings. Query by the picker close control
    // rather than tying this regression to presentation copy.
    await page.getByRole('button', { name: 'Close voice picker', exact: true }).waitFor()
    await page.keyboard.press('Escape')
    await settings.waitFor()
    await page.keyboard.press('Escape')
    await settings.waitFor({ state: 'detached' })
    // Focus is restored by the dialog's close handler, just after it detaches.
    await settingsButton.evaluate(el => new Promise((resolve, reject) => {
      const started = performance.now()
      const check = () => el === document.activeElement ? resolve(true)
        : performance.now() - started > 2000 ? reject(new Error('focus did not return to settings')) : requestAnimationFrame(check)
      check()
    }))
    const generate = page.getByRole('button', { name: 'Generate', exact: true })
    const rect = await generate.boundingBox()
    assert.ok(rect.y + rect.height <= 844, `Generate is reachable at ${width}px`)
    await generate.click()
    await page.getByText('Fixture: voice service unavailable', { exact: true }).first().waitFor()
    assert.equal(ttsBody.speed, 1.1)
    assert.equal(ttsBody.volume, 1)
    assert.equal(ttsBody.format, 'wav')
    assert.match(ttsBody.text, /\[pause\]/)

    const navButton = page.getByRole('button', { name: 'Open workspace navigation' })
    await navButton.click()
    const nav = page.getByRole('dialog', { name: 'Workspace navigation' })
    await nav.getByRole('button', { name: 'More tools', exact: true }).click()
    assert.equal(await nav.getByRole('button', { name: 'More tools', exact: true }).getAttribute('aria-expanded'), 'true')
    await nav.getByRole('menuitem', { name: 'Speech to Text', exact: true }).waitFor()
    // Tab cannot escape the drawer and Escape restores the opener.
    for (let i = 0; i < 22; i++) await page.keyboard.press('Tab')
    assert.equal(await nav.evaluate(el => el.contains(document.activeElement)), true)
    await page.keyboard.press('Escape')
    assert.equal(await navButton.evaluate(el => el === document.activeElement), true)

    await page.goto(`${base}/voice-studio?tab=audiobooks`)
    await page.getByRole('button', { name: 'New Project', exact: true }).click()
    await page.getByLabel('Chapter title', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Tags', exact: true }).click()
    await page.getByRole('button', { name: '[pause] Short dramatic breath', exact: true }).click()
    assert.ok(await page.getByText('[pause]', { exact: true }).count() > 0)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    assert.equal(overflow, false, `Story canvas overflow at ${width}px`)

    await page.goto(`${base}/voice?tab=image-video`)
    const send = page.getByRole('button', { name: 'Generate visual', exact: true })
    await send.waitFor()
    assert.equal(await send.isDisabled(), true)
    const sendRect = await send.boundingBox()
    assert.ok(sendRect.y + sendRect.height <= 844, `Visual send is reachable at ${width}px`)
    assert.equal(await page.getByRole('button', { name: 'Lip sync', exact: true }).count(), 0)
    await page.getByRole('button', { name: 'Generation frame settings' }).click()
    await page.getByRole('button', { name: '9:16', exact: true }).click()
    await page.getByRole('textbox', { name: 'Visual prompt' }).fill('Lagos at dawn, copper sunlight')
    let visualBody
    await page.route('**/api/generate/text-to-image', route => {
      visualBody = route.request().postDataJSON()
      return route.fulfill({ status: 503, json: { error: 'Fixture: image service unavailable' } })
    })
    await send.click()
    await page.getByText('Fixture: image service unavailable', { exact: true }).first().waitFor()
    assert.match(visualBody.prompt, /aspect ratio 9:16/)
    assert.equal(visualBody.model, 'pi-1.5-turbo')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    checks.push(`${width}px: editor/tags, native sliders, nested sheets, focus/Tab/Escape, request payloads/errors, story canvas, visual composer PASS`)
    await context.close()
  }
  // An anonymous visitor still sees the authentication gate, not the studio.
  const page = await browser.newPage()
  await page.route('**/api/developers/auth/session', route => route.fulfill({ json: { authenticated: false } }))
  await page.goto(`${base}/voice`)
  await page.getByText('Sign in to unlock', { exact: false }).first().waitFor()
  assert.equal(await page.locator('#tts-script-textarea').count(), 0)
  checks.push('Anonymous /voice authentication gate PASS')
  console.log(checks.join('\n'))
  await browser.close()
})().catch(error => { console.error(error); process.exit(1) })
