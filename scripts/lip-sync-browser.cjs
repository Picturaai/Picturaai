// Local-only visual/interaction proof. Synthetic session and audio, mocked
// generation responses. Never calls fal, Fish Audio or a production database.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const out = process.env.PROOF_OUT || fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'pictura-lip-sync-'))
fs.mkdirSync(out, { recursive: true })
const fixtureVideo = path.join(out, 'fixture.mp4')
// A static portrait + silent test audio, NOT a claimed lip-sync sample.
// Requires ffmpeg; writes only to the proof folder, never public/ or git.
execFileSync('ffmpeg', ['-y', '-loop', '1', '-i', path.join(process.cwd(), 'public/images/african/tunde.jpg'),
  '-f', 'lavfi', '-i', 'anullsrc=r=8000:cl=mono', '-t', '2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
  '-vf', 'scale=640:-2', '-c:a', 'aac', fixtureVideo], { stdio: 'ignore' })
const id = '20000000-0000-4000-8000-000000000001'
function wav() {
  const b = Buffer.alloc(44 + 32000)
  b.write('RIFF'); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34)
  b.write('data', 36); b.writeUInt32LE(32000, 40)
  return b
}
async function mocks(page, configured = true) {
  await page.route('**/lip-sync-fixture.mp4', route => route.fulfill({ body: fs.readFileSync(fixtureVideo), contentType: 'video/mp4' }))
  await page.addInitScript(() => {
    // Hide local Next.js dev chrome in captures, not any product UI.
    new MutationObserver(() => document.querySelectorAll('nextjs-portal').forEach(el => { el.style.display = 'none' }))
      .observe(document, { childList: true, subtree: true })
  })
  await page.route('**/api/developers/auth/session', route => route.fulfill({
    json: { authenticated: true, developer: { id: 'fixture', name: 'Studio Creator', email: 'creator@example.com', credits: 9000 } },
  }))
  await page.route('**/api/voice/models', route => route.fulfill({ json: { configured: true } }))
  await page.route('**/api/voice/tts', route => route.fulfill({
    status: 200, body: wav(), contentType: 'audio/wav', headers: { 'X-Voice-Model': 's3-pro' },
  }))
  let state = null
  let mode = 'complete'
  let submissions = 0
  let posts = []
  await page.route('**/api/generate/lip-sync*', async route => {
    const req = route.request()
    if (req.url().includes('capabilities')) return route.fulfill({ json: { configured, credits: 10, maxSeconds: 30 } })
    if (req.method() === 'POST') {
      submissions++
      posts.push(req.postDataBuffer())
      state = { id, status: mode === 'fail' ? 'failed' : 'queued', credits: 10, ...(mode === 'fail' ? { error: 'Fixture: the portrait could not be animated. Credits returned.' } : {}) }
      return route.fulfill({ status: mode === 'fail' ? 422 : 202, json: { job: state } })
    }
    if (req.url().includes('id=') && state?.status === 'queued' && mode === 'complete') {
      state = { id, status: 'completed', credits: 10, url: 'http://localhost:3000/lip-sync-fixture.mp4' }
    }
    return route.fulfill({ json: { job: state } })
  })
  return {
    posts, submissions: () => submissions, setMode: value => { mode = value },
    reset: () => { state = null }, setState: value => { state = value },
  }
}
async function selectFiles(page) {
  await page.getByLabel('Portrait image', { exact: true }).setInputFiles(path.join(process.cwd(), 'public/images/african/tunde.jpg'))
  await page.getByLabel('Speech audio', { exact: true }).setInputFiles({ name: 'studio-speech.wav', mimeType: 'audio/wav', buffer: wav() })
}
async function noOverflow(page, width) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `No horizontal overflow at ${width}px`)
}
;(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] })
  const checks = []
  for (const width of [320, 360, 390, 430, 768, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const service = await mocks(page)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    // Baseline from #63, same viewport/session/theme.
    await page.goto('http://localhost:3001/voice?tab=image-video')
    await page.getByRole('button', { name: 'Generate visual', exact: true }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Lip sync', exact: true }).count(), 0)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `${out}/before-${width}.png`, fullPage: true })

    await page.goto('http://localhost:3000/voice?tab=image-video')
    await page.getByRole('button', { name: 'Lip sync', exact: true }).click()
    await page.getByRole('heading', { name: 'Give your portrait a voice.', exact: true }).waitFor()
    await selectFiles(page)
    const generate = page.getByRole('button', { name: 'Generate lip sync · 10 credits', exact: true })
    assert.equal(await generate.isDisabled(), true, 'Consent is required')
    await page.getByRole('checkbox').check()
    await generate.waitFor({ state: 'visible' })
    assert.equal(await generate.isEnabled(), true)
    await page.evaluate(() => document.fonts.ready)
    await noOverflow(page, width)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `${out}/after-${width}.png`, fullPage: true })
    const subject = await page.locator('section[aria-labelledby="lip-sync-title"]').boundingBox()
    console.log(JSON.stringify({ width, subject }))
    await generate.click()
    await page.getByText('Your video is in the queue…', { exact: true }).waitFor()
    await page.getByText('Your video is ready', { exact: true }).waitFor()
    assert.equal(service.submissions(), 1)
    const body = service.posts[0].toString('latin1')
    assert.match(body, /name="image"/); assert.match(body, /name="audio"/); assert.match(body, /name="consent"/)
    // The provider determines resolution: no invented HD claim on this player.
    assert.equal(await page.getByText('1280×720 HD', { exact: true }).count(), 0)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `${out}/result-${width}.png`, fullPage: true })
    await page.getByRole('button', { name: 'Download', exact: true }).click()
    await page.getByRole('button', { name: 'Download MP4', exact: true }).waitFor()
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download MP4', exact: true }).click()
    assert.match((await download).suggestedFilename(), /^pictura-lip-sync-.*\.mp4$/)
    await page.reload()
    await page.getByRole('button', { name: 'Lip sync', exact: true }).click()
    await page.getByText('Your video is ready', { exact: true }).waitFor()
    assert.equal(service.submissions(), 1, 'Reload recovers, never resubmits')

    // Definitive provider failure displays refund and re-enables the form.
    service.reset(); service.setMode('fail')
    await page.reload()
    await page.getByRole('button', { name: 'Lip sync', exact: true }).click()
    await selectFiles(page)
    await page.getByRole('checkbox').check()
    await generate.click()
    await page.getByText('This clip couldn’t be generated', { exact: true }).waitFor()
    assert.equal(await generate.isEnabled(), true)
    await noOverflow(page, width)
    checks.push(`${width}px: configured gate, upload/consent, multipart inputs, queue → player/download, reload recovery, failure/refund, no overflow PASS`)
    assert.deepEqual(errors, [], 'No uncaught browser errors')
    await context.close()
  }
  // Exercise the actual TTS-to-lip-sync bridge without a page reload.
  const context = await browser.newContext({ viewport: { width: 390, height: 1000 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  await mocks(page)
  await page.goto('http://localhost:3000/voice?tab=tts')
  await page.locator('#tts-script-textarea').fill('Synthetic browser test speech.')
  await page.getByRole('button', { name: 'Generate', exact: true }).click()
  await page.locator('audio').first().waitFor({ state: 'attached' })
  await page.getByRole('button', { name: 'Open workspace navigation', exact: true }).click()
  await page.getByRole('dialog', { name: 'Workspace navigation', exact: true }).getByRole('button', { name: /Image & Video/ }).click()
  await page.getByRole('button', { name: 'Lip sync', exact: true }).click()
  const source = page.getByLabel('Audio source', { exact: true })
  await page.waitForFunction(() => document.querySelector('#lip-audio-source')?.options.length === 2)
  const value = await source.locator('option').nth(1).getAttribute('value')
  await source.selectOption(value)
  await page.getByLabel('Selected speech preview', { exact: true }).waitFor()
  checks.push('Generated studio speech is selectable with a real local blob in lip sync PASS')
  await context.close()

  for (const configured of [false]) {
    const p = await browser.newPage()
    await mocks(p, configured)
    await p.goto('http://localhost:3000/voice?tab=image-video')
    await p.getByRole('button', { name: 'Generate visual', exact: true }).waitFor()
    assert.equal(await p.getByRole('button', { name: 'Lip sync', exact: true }).count(), 0)
    checks.push('Unconfigured server keeps lip-sync controls hidden PASS')
    await p.close()
  }
  fs.writeFileSync(`${out}/browser-checks.txt`, checks.join('\n') + '\n')
  console.log(checks.join('\n'))
  await browser.close()
})().catch(error => { console.error(error); process.exit(1) })
