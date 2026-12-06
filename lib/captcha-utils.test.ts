import test from 'node:test'
import assert from 'node:assert/strict'
import {
  generateUniqueNumericOptions,
  encodeCaptchaToken,
  decodeCaptchaToken,
  isCaptchaTokenValid,
  isImageSelectionCorrect,
} from './captcha-utils'

test('generateUniqueNumericOptions always returns 4 strictly unique positive strings containing answer', () => {
  for (const ans of [2, 5, 12, 48, 120]) {
    const opts = generateUniqueNumericOptions(ans, 4)
    assert.equal(opts.length, 4)
    assert.equal(new Set(opts).size, 4)
    assert.ok(opts.includes(String(ans)))
    for (const o of opts) {
      assert.ok(Number(o) > 0)
    }
  }
})

test('encodeCaptchaToken and decodeCaptchaToken round-trip and validate expiry', () => {
  const now = 1_750_000_000_000
  const token = encodeCaptchaToken({
    t: now,
    s: 'demo',
    v: true,
    i: 12,
    steps: 1,
    r: 'abc123',
  })
  const decoded = decodeCaptchaToken(token)
  assert.equal(decoded?.v, true)
  assert.equal(decoded?.s, 'demo')
  assert.deepEqual(isCaptchaTokenValid(decoded, now + 10_000), { valid: true })
  assert.equal(isCaptchaTokenValid(decoded, now + 6 * 60 * 1000).valid, false)
})

test('isImageSelectionCorrect requires exact set equality regardless of order', () => {
  assert.equal(isImageSelectionCorrect(['3', '1', '5'], ['1', '3', '5']), true)
  assert.equal(isImageSelectionCorrect(['1', '3'], ['1', '3', '5']), false)
  assert.equal(isImageSelectionCorrect(['1', '3', '2'], ['1', '3', '5']), false)
})
