import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  verifyAndConsumeCaptchaToken,
  resetSecurityStoresForTest,
  checkRateLimit,
  computeCreditsFromNgnAmount,
  validatePublicWebhookUrl,
  escapeHtml,
} from './security-utils'
import { encodeCaptchaToken } from './captcha-utils'
import { hashPassword, verifyPassword, hashApiKey } from './email'
import { parseMarkdown, sanitizeHtml } from './markdown'
import crypto from 'node:crypto'

describe('Security utilities and safeguards', () => {
  beforeEach(() => {
    resetSecurityStoresForTest()
  })

  it('rejects missing, malformed, expired, and replayed CAPTCHA tokens', () => {
    const now = 1_750_000_000_000
    assert.equal(verifyAndConsumeCaptchaToken('', now).valid, false)
    assert.equal(verifyAndConsumeCaptchaToken(null, now).valid, false)

    const validToken = encodeCaptchaToken({
      t: now - 2_000,
      s: 'pictura_login',
      v: true,
      i: 5,
      steps: 1,
      r: 'nonce123',
    })

    // First use succeeds
    assert.equal(verifyAndConsumeCaptchaToken(validToken, now).valid, true)
    // Replay of the exact same token is blocked
    assert.equal(verifyAndConsumeCaptchaToken(validToken, now + 1000).valid, false)

    // Expired token is blocked
    const expiredToken = encodeCaptchaToken({
      t: now - 10 * 60 * 1000,
      s: 'pictura_login',
      v: true,
      i: 4,
      steps: 1,
      r: 'old',
    })
    assert.equal(verifyAndConsumeCaptchaToken(expiredToken, now).valid, false)
  })

  it('enforces sliding-window rate limits cleanly', () => {
    const now = 1_750_000_000_000
    assert.equal(checkRateLimit('ip:1', 2, 60_000, now).allowed, true)
    assert.equal(checkRateLimit('ip:1', 2, 60_000, now + 1000).allowed, true)
    const blocked = checkRateLimit('ip:1', 2, 60_000, now + 2000)
    assert.equal(blocked.allowed, false)
    assert.ok(blocked.retryAfterSec > 0)
    // Window expires -> allowed again
    assert.equal(checkRateLimit('ip:1', 2, 60_000, now + 61_000).allowed, true)
  })

  it('hashes passwords with unique salts using scrypt and supports legacy verification', () => {
    const h1 = hashPassword('MySecurePass123!')
    const h2 = hashPassword('MySecurePass123!')
    assert.ok(h1.startsWith('scrypt$'))
    assert.notEqual(h1, h2)
    assert.equal(verifyPassword('MySecurePass123!', h1), true)
    assert.equal(verifyPassword('WrongPass', h1), false)

    // Legacy SHA-256 hash compatibility
    const legacy = crypto.createHash('sha256').update('LegacyPass99').digest('hex')
    assert.equal(verifyPassword('LegacyPass99', legacy), true)
    assert.equal(verifyPassword('OtherPass', legacy), false)

    // Deterministic API key digest
    assert.equal(hashApiKey('pic_test_123'), hashApiKey('pic_test_123'))
  })

  it('derives credits strictly from valid NGN amounts', () => {
    assert.equal(computeCreditsFromNgnAmount(50), null)
    assert.equal(computeCreditsFromNgnAmount(-500), null)
    assert.equal(computeCreditsFromNgnAmount(Number.NaN), null)
    assert.equal(computeCreditsFromNgnAmount(2500), 2500)
  })

  it('blocks SSRF targets in webhook URLs (localhost, loopback, cloud metadata, private IPs)', async () => {
    const blockedUrls = [
      'http://127.0.0.1:3000/admin',
      'https://localhost/secret',
      'https://169.254.169.254/latest/meta-data/',
      'https://10.0.0.1/internal',
      'https://192.168.1.5/hook',
      'https://[::1]/hook',
      'http://example.com/hook', // requireHttps: true rejects plain http
    ]

    for (const url of blockedUrls) {
      const res = await validatePublicWebhookUrl(url, { resolveDns: false, requireHttps: true })
      assert.equal(res.valid, false, `Expected ${url} to be blocked`)
    }

    const allowed = await validatePublicWebhookUrl('https://hooks.example.com/pictura', {
      resolveDns: false,
      requireHttps: true,
    })
    assert.equal(allowed.valid, true)
  })

  it('sanitizes XSS payloads in HTML, markdown links, and email escaping', () => {
    const dirty = '<p>Hello</p><script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">x</a>'
    const clean = sanitizeHtml(dirty)
    assert.equal(clean.includes('<script'), false)
    assert.equal(clean.includes('onerror'), false)
    assert.equal(clean.includes('javascript:'), false)
    assert.equal(clean.includes('<p>Hello</p>'), true)

    const md = parseMarkdown('[Click me](javascript:alert(1)) and [Safe](https://picturaai.sbs)')
    assert.equal(md.includes('javascript:'), false)
    assert.equal(md.includes('https://picturaai.sbs'), true)

    assert.equal(escapeHtml('<script>"Bob" & \'Alice\'</script>'), '&lt;script&gt;&quot;Bob&quot; &amp; &#39;Alice&#39;&lt;/script&gt;')
  })
})
