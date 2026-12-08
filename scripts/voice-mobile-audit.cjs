// Real app, synthetic session only; never submits to a paid service.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function auditMobile(browser, base) {
  const out = process.env.AUDIT_OUT || '/tmp/mobile-proof'
  fs.mkdirSync(out, { recursive: true })
  const results = []
  const failures = []
  for (const width of (process.env.AUDIT_WIDTHS || '320,360,390,430,768').split(',').map(Number)) {
    const context = await browser.newContext({
      viewport: { width, height: 844 }, deviceScaleFactor: width === 390 ? 2 : 1,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    // Next's development-only launcher sits over the bottom-left corner; it is never product UI.
    const navigate = page.goto.bind(page)
    page.goto = async (...args) => {
      const response = await navigate(...args)
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
      return response
    }
    page.setDefaultTimeout(10000)
    await page.route('**/api/**', route => {
      const url = new URL(route.request().url())
      if (url.pathname === '/api/developers/auth/session') return route.fulfill({
        json: { authenticated: true, developer: { id: 'fixture', name: 'Studio Creator', email: 'creator@example.com', credits: 9000 } },
      })
      if (url.pathname === '/api/voice/models') return route.fulfill({ json: { configured: true } })
      if (url.pathname === '/api/voice/stt') return route.fulfill({
        json: { text: 'Fixture transcript for a narrow-screen layout check.', segments: [{ start: 0, end: 1, text: 'Fixture transcript for a narrow-screen layout check.' }] },
      })
      return route.fulfill({ status: 503, json: { error: 'Fixture: service unavailable' } })
    })
    // Do not allow analytics, remote media or accidental provider calls.
    await page.route(url => url.origin !== new URL(base).origin && !/font/.test(url.host), route => route.abort())
    const shot = async name => {
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await page.evaluate(() => scrollTo(0, 0))
      const metrics = await page.evaluate(() => {
        const visible = el => {
          const r = el.getBoundingClientRect(), s = getComputedStyle(el)
          return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[inert],[aria-hidden="true"]')
        }
        const scope = [...document.querySelectorAll('[role="dialog"]')].at(-1) || document.querySelector('.voice-studio')
        const controls = [...scope.querySelectorAll('button,a[href],select,input:not([type=hidden]):not([type=file]),textarea,[role=button],label:has(input[type=file]),audio[controls]')].filter(visible)
        const small = controls.filter(el => {
          const r = el.getBoundingClientRect()
          return r.width < 43.9 || r.height < 43.9
        }).map(el => ({ name: el.getAttribute('aria-label') || el.textContent.trim().slice(0, 70) || el.getAttribute('placeholder'), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }))
        const truncated = [...scope.querySelectorAll('h1,h2,h3,h4,p,span')].filter(visible).filter(el => getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1)
          // A one-line title may shorten, as the reference does, when its full text stays available.
          .filter(el => el.getAttribute('title') !== el.textContent.trim()).map(el => el.textContent.trim().slice(0,100))
        const dialogs = [...document.querySelectorAll('[role="dialog"]')].map(el => {
          const r = el.getBoundingClientRect()
          return { x: r.x, y: r.y, w: r.width, h: r.height }
        })
        return { documentWidth: document.documentElement.scrollWidth, viewport: innerWidth, small, truncated, dialogs }
      })
      const record = { screen: name, width, ...metrics }
      results.push(record)
      fs.writeFileSync(path.join(out, 'audit.json'), JSON.stringify({ results, failures }, null, 2))
      if (metrics.documentWidth > width) failures.push(`${name} ${width}: document overflow ${metrics.documentWidth}`)
      if (metrics.small.length) failures.push(`${name} ${width}: ${metrics.small.length} targets under 44px: ${metrics.small.map(x => x.name).join(', ')}`)
      if (metrics.truncated.length) failures.push(`${name} ${width}: truncated text: ${metrics.truncated.join(', ')}`)
      if (metrics.dialogs.some(r => r.x < -1 || r.y < -1 || r.x + r.w > width + 1 || r.y + r.h > 845)) failures.push(`${name} ${width}: clipped dialog`)
      await page.screenshot({ path: path.join(out, `${name}-${width}.png`), fullPage: true })
    }
    const nav = async name => {
      await page.getByRole('button', { name: 'Open workspace navigation', exact: true }).click()
      const drawer = page.getByRole('dialog', { name: 'Workspace navigation', exact: true })
      if (['Sound Effects', 'Stem Splitter', 'Speech to Text'].includes(name)) {
        const more = drawer.getByRole('button', { name: 'More tools', exact: true })
        if (await more.getAttribute('aria-expanded') !== 'true') await more.click()
      }
      const label = ['Image & Video', 'Generation History'].includes(name) ? new RegExp(`^${name}`) : name
      // More's tools open as a flyout menu, so they are menu items rather than buttons.
      const role = ['Sound Effects', 'Stem Splitter', 'Speech to Text'].includes(name) ? 'menuitem' : 'button'
      await drawer.getByRole(role, { name: label, exact: true }).click()
      await drawer.waitFor({ state: 'detached' })
      await page.evaluate(() => scrollTo(0, 0))
    }
    await page.goto(`${base}/voice-studio`)
    await page.getByRole('button', { name: 'Open workspace navigation', exact: true }).waitFor()
    await shot('home')
    await page.getByRole('button', { name: 'Open workspace navigation', exact: true }).click()
    await page.getByRole('dialog', { name: 'Workspace navigation' }).getByRole('button', { name: 'More tools', exact: true }).click()
    await shot('drawer')
    await page.keyboard.press('Escape')
    await nav('Voices')
    await shot('voices')
    await nav('Create Voice')
    await shot('create-voice')
    await page.getByRole('button', { name: /Instant Voice Clone/ }).click()
    await shot('instant-clone')
    const audioFixture = { name: 'a-very-long-studio-recording-file-name-for-a-mobile-layout-check.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(128) }
    await page.locator('input[type=file]').setInputFiles(audioFixture)
    await shot('instant-clone-file')
    await nav('Audiobooks')
    await shot('audiobooks')
    await page.getByRole('button', { name: /Open .* in Story Studio/ }).first().click()
    await shot('story-editor')
    await page.getByRole('button', { name: 'Open chapters list', exact: true }).click()
    await shot('story-chapters')
    await page.getByRole('button', { name: 'Chapter voice settings', exact: true }).click()
    await shot('story-settings')
    const chapterHistory = page.getByRole('button', { name: 'Chapter generation history', exact: true })
    // Baseline capture only: current head's Generate overlaps this at 320px.
    // The final run always uses a real pointer click and must pass hit testing.
    if (process.env.AUDIT_ONLY === '1') await chapterHistory.evaluate(el => el.click())
    else await chapterHistory.click()
    await shot('story-history')
    await page.getByRole('button', { name: 'Tags', exact: true }).click()
    await shot('story-tags')
    await page.getByRole('button', { name: 'Close expressive cues', exact: true }).click()
    await page.getByRole('button', { name: /Switch speaker for block 1,/ }).click()
    await shot('story-narrator')
    await page.getByRole('button', { name: 'Close narrator picker', exact: true }).click()
    await page.getByLabel('Chapter title', { exact: true }).fill('A long chapter title for a small screen')
    await shot('story-long-chapter-title')
    await page.getByRole('button', { name: 'Open chapters list', exact: true }).click()
    await page.getByRole('button', { name: /All audiobooks/ }).click()
    await page.getByRole('button', { name: 'New Project', exact: true }).click()
    await shot('story-new-job')
    await page.getByRole('button', { name: 'Open chapters list', exact: true }).click()
    await page.getByRole('button', { name: /All audiobooks/ }).click()
    await shot('audiobooks-saved')
    await nav('Text to Speech')
    await shot('tts')
    await page.getByRole('button', { name: 'Insert a performance tag', exact: true }).click()
    await shot('tts-tags')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Open TTS settings and audio controls', exact: true }).click()
    await shot('tts-settings')
    await page.getByRole('button', { name: 'Add another voice', exact: true }).click()
    await shot('voice-picker')
    await page.getByRole('dialog').last().getByRole('button').filter({ hasText: 'Kofi Mensah' }).first().click()
    await shot('tts-two-voices')
    await page.getByRole('button', { name: 'Remove co-speaker voice', exact: true }).click()
    await page.getByRole('button', { name: 'History', exact: true }).click()
    await shot('tts-history')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Insert a performance tag', exact: true }).click()
    await page.getByRole('button', { name: 'How tags work' }).click()
    await shot('expression-guide')
    await page.keyboard.press('Escape')
    for (const [label, name] of [['Sound Effects','sound-effects'],['Stem Splitter','stem-splitter'],['Speech to Text','speech-to-text']]) {
      await nav(label); await shot(name)
      if (name === 'sound-effects') {
        await page.locator('textarea').fill('Gentle rain on glass')
        await page.getByRole('button', { name: 'Generate Sound', exact: true }).click()
        await page.getByRole('button', { name: 'Open Player', exact: true }).waitFor()
        await shot('sound-effects-result')
      }
      if (name === 'stem-splitter') {
        await page.getByRole('button', { name: 'Try Studio Sample', exact: true }).click()
        await page.getByText('Vocals Stem', { exact: true }).waitFor()
        await shot('stem-splitter-result')
      }
      if (name === 'speech-to-text') {
        await page.locator('input[type=file]').setInputFiles(audioFixture)
        await shot('speech-to-text-file')
        await page.getByRole('button', { name: 'Transcribe Audio', exact: true }).click()
        await page.getByText('Fixture transcript for a narrow-screen layout check.', { exact: true }).first().waitFor()
        await shot('speech-to-text-transcript')
      }
    }
    await nav('Image & Video')
    await shot('image-video')
    await page.getByRole('button', { name: 'Open African avatars gallery', exact: true }).click()
    assert.equal(await page.locator('.voice-avatar-sheet .group').evaluateAll(cards =>
      cards.every(card => card.scrollHeight <= card.clientHeight + 1)), true, `Avatar names/captions are not clipped at ${width}px`)
    await shot('avatars')
    await page.getByRole('button', { name: 'Close avatars modal', exact: true }).click()
    await page.getByRole('button', { name: 'Image refs', exact: true }).click()
    await page.getByText('Pick a Pictura Reference or Upload', { exact: true }).waitFor()
    await shot('image-references')
    await page.getByRole('button', { name: 'Image refs', exact: true }).click()
    await page.getByRole('button', { name: 'Generation frame settings', exact: true }).click()
    await shot('image-frame')
    await page.getByRole('button', { name: 'Generation frame settings', exact: true }).click()
    await page.getByRole('button', { name: 'Pictura 1.5 Turbo', exact: true }).last().click()
    await shot('image-model')
    await page.getByRole('button', { name: /Pictura 1.0.*Classic editorial/ }).click()
    await page.getByRole('button', { name: 'Video', exact: true }).last().click()
    await shot('video')
    await page.getByRole('button', { name: 'Assist', exact: true }).click()
    await shot('visual-assist')
    await page.getByRole('button', { name: 'Open media history', exact: true }).click()
    await shot('media-history')
    await nav('Asset Library')
    await shot('asset-library-empty')
    await nav('Generation History')
    await shot('generation-history')
    await page.getByRole('button', { name: /More actions for/ }).first().click()
    await shot('more-actions')
    await page.getByRole('button', { name: 'Save to Assets', exact: true }).click()
    await nav('Asset Library')
    await shot('asset-library-saved')
    await page.getByRole('button', { name: 'Open focused audio player', exact: true }).click()
    await page.getByText('Fixture: service unavailable', { exact: true }).first().waitFor({ state: 'hidden' })
    await shot('audio-player')
    await page.getByRole('button', { name: 'Close player', exact: true }).click()
    await nav('Billing')
    await shot('billing-individual')
    await page.getByRole('switch', { name: 'Toggle annual billing', exact: true }).click()
    await shot('billing-monthly')
    await page.getByRole('button', { name: 'Team & Enterprise', exact: true }).click()
    await shot('billing-team')
    await page.getByRole('button', { name: 'How credit balance works', exact: true }).click()
    await shot('billing-credit-info')
    await page.getByRole('button', { name: 'Manage', exact: true }).click()
    if (await page.getByRole('button', { name: 'Select voice language', exact: true }).isVisible()) {
      await page.getByRole('button', { name: 'Select voice language', exact: true }).click()
      await shot('language-menu')
      await page.getByRole('button', { name: 'Select voice language', exact: true }).click()
      // Opening a different topbar menu dismisses Billing's outside-click menu.
      await page.getByRole('button', { name: 'Manage', exact: true }).click()
    }
    await shot('billing-manage')
    await page.getByRole('button', { name: 'Manage', exact: true }).click()
    await page.getByRole('button', { name: 'Open account menu', exact: true }).click()
    await shot('account-menu')
    await page.getByRole('button', { name: 'Log out', exact: true }).click()
    await shot('logout-dialog')
    await context.close()
  }
  fs.writeFileSync(path.join(out, 'audit.json'), JSON.stringify({ results, failures }, null, 2))
  fs.writeFileSync(path.join(out, 'matrix.md'), [
    '| Screen / state | 320 | 360 | 390 | 430 | 768 |', '|---|---|---|---|---|---|',
    ...[...new Set(results.map(r => r.screen))].map(screen => `| ${screen} | ${[320,360,390,430,768].map(w => results.some(r=>r.screen===screen&&r.width===w)?'Checked':'—').join(' | ')} |`),
    '', `States checked: ${results.length}`, ...failures,
  ].join('\n'))
  console.log(`Mobile matrix: ${results.length} states; ${failures.length} findings. ${out}/audit.json`)
  if (process.env.AUDIT_ONLY !== '1') assert.equal(failures.length, 0, failures.join('\n'))
}
module.exports = { auditMobile }
if (require.main === module) {
  const { chromium } = require('playwright')
  ;(async () => {
    const browser = await chromium.launch({ args: ['--no-sandbox'] })
    try { await auditMobile(browser, process.env.BASE_URL || 'http://localhost:3000') }
    finally { await browser.close() }
  })().catch(error => { console.error(error); process.exit(1) })
}
