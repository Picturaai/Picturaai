import test from 'node:test'
import assert from 'node:assert/strict'
import {
  generateUniqueNumericOptions,
  encodeCaptchaToken,
  decodeCaptchaToken,
  isCaptchaTokenValid,
  isImageSelectionCorrect,
} from './captcha-utils'
import {
  verifyAndConsumeCaptchaToken,
  resetSecurityStoresForTest,
} from './security-utils'

test('generateUniqueNumericOptions always includes exact answer and unique positive choices', () => {
  for (let i = 0; i < 20; i++) {
    const options = generateUniqueNumericOptions(14, 4)
    assert.equal(options.length, 4)
    assert.equal(new Set(options).size, 4)
    assert.ok(options.includes('14'))
    for (const opt of options) {
      assert.ok(Number(opt) > 0)
    }
  }
})

test('encodeCaptchaToken and decodeCaptchaToken round-trip cleanly', () => {
  const now = Date.now()
  const token = encodeCaptchaToken({
    t: now,
    s: 'pic_site_live_123',
    v: true,
    i: 8,
    steps: 1,
    r: 'abc12345',
  })
  const decoded = decodeCaptchaToken(token)
  assert.ok(decoded)
  assert.equal(decoded?.t, now)
  assert.equal(decoded?.s, 'pic_site_live_123')
  assert.equal(decoded?.v, true)
  assert.equal(decoded?.steps, 1)
})

test('isCaptchaTokenValid enforces completed steps >= 1 and 5-minute TTL', () => {
  const now = 1_700_000_000_000
  assert.equal(
    isCaptchaTokenValid({ t: now - 5_000, s: 'demo', v: true, i: 3, steps: 1, r: 'x' }, now).valid,
    true
  )
  // Silent bypass tokens with steps: 0 must be rejected
  assert.equal(
    isCaptchaTokenValid({ t: now - 5_000, s: 'demo', v: true, i: 3, steps: 0, r: 'x' }, now).valid,
    false
  )
  // Expired tokens (> 5 minutes) must be rejected
  assert.equal(
    isCaptchaTokenValid({ t: now - 6 * 60 * 1000, s: 'demo', v: true, i: 3, steps: 1, r: 'x' }, now).valid,
    false
  )
  // Future timestamps beyond clock skew must be rejected
  assert.equal(
    isCaptchaTokenValid({ t: now + 60_000, s: 'demo', v: true, i: 3, steps: 1, r: 'x' }, now).valid,
    false
  )
})

test('isImageSelectionCorrect matches exact target sets regardless of order', () => {
  assert.equal(isImageSelectionCorrect(['3', '1', '5'], ['1', '3', '5']), true)
  assert.equal(isImageSelectionCorrect(['1', '3'], ['1', '3', '5']), false)
  assert.equal(isImageSelectionCorrect(['1', '3', '2'], ['1', '3', '5']), false)
})

test('verifyAndConsumeCaptchaToken validates once and blocks replay', () => {
  resetSecurityStoresForTest()
  const now = 1_700_000_000_000
  const token = encodeCaptchaToken({
    t: now - 1_000,
    s: 'demo',
    v: true,
    i: 4,
    steps: 1,
    r: 'replay-test',
  })

  assert.equal(verifyAndConsumeCaptchaToken(token, now).valid, true)
  assert.equal(verifyAndConsumeCaptchaToken(token, now).valid, false)

  const zeroStepToken = encodeCaptchaToken({
    t: now - 1_000,
    s: 'demo',
    v: true,
    i: 4,
    steps: 0,
    r: 'zero-step',
  })
  assert.equal(verifyAndConsumeCaptchaToken(zeroStepToken, now).valid, false)
})
