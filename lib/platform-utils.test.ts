import test from 'node:test'
import assert from 'node:assert/strict'
import {
  resolveSwipeIndex,
  getCircularOffset,
  computeTimeframeMetrics,
  computeOnboardingStatus,
} from './platform-utils'

test('resolveSwipeIndex advances on left swipe and wraps cleanly', () => {
  assert.equal(resolveSwipeIndex({ currentIndex: 0, totalSlides: 5, dragOffsetPx: -72 }), 1)
  assert.equal(resolveSwipeIndex({ currentIndex: 4, totalSlides: 5, dragOffsetPx: -60 }), 0)
})

test('resolveSwipeIndex moves back on right swipe and wraps cleanly', () => {
  assert.equal(resolveSwipeIndex({ currentIndex: 2, totalSlides: 5, dragOffsetPx: 64 }), 1)
  assert.equal(resolveSwipeIndex({ currentIndex: 0, totalSlides: 5, dragOffsetPx: 80 }), 4)
})

test('resolveSwipeIndex keeps current slide when drag is below threshold', () => {
  assert.equal(resolveSwipeIndex({ currentIndex: 2, totalSlides: 5, dragOffsetPx: -20 }), 2)
  assert.equal(resolveSwipeIndex({ currentIndex: 2, totalSlides: 5, dragOffsetPx: 30 }), 2)
})

test('getCircularOffset computes shortest signed distance around deck', () => {
  assert.equal(getCircularOffset(1, 0, 5), 1)
  assert.equal(getCircularOffset(4, 0, 5), -1)
  assert.equal(getCircularOffset(0, 4, 5), 1)
  assert.equal(getCircularOffset(2, 2, 5), 0)
})

test('computeTimeframeMetrics scales usage cleanly and handles zero state', () => {
  const zero = computeTimeframeMetrics({ thisMonth: 0, lastMonth: 0, totalRequests: 0 }, '7d')
  assert.equal(zero.requests, 0)
  assert.equal(zero.series.every((v) => v === 0), true)

  const week = computeTimeframeMetrics({ thisMonth: 420, lastMonth: 180, totalRequests: 1200 }, '7d')
  const month = computeTimeframeMetrics({ thisMonth: 420, lastMonth: 180, totalRequests: 1200 }, '30d')
  assert.equal(month.requests, 420)
  assert.ok(week.requests > 0 && week.requests < month.requests)
  assert.equal(week.series.length, 7)
})

test('computeOnboardingStatus tracks completed developer onboarding steps', () => {
  const fresh = computeOnboardingStatus({ apiKeyCount: 0, totalRequests: 0, creditsBalance: 0 })
  assert.equal(fresh.completedCount, 0)
  assert.equal(fresh.totalCount, 3)

  const active = computeOnboardingStatus({ apiKeyCount: 2, totalRequests: 14, creditsBalance: 10 })
  assert.equal(active.hasApiKey, true)
  assert.equal(active.hasTestedModel, true)
  assert.equal(active.hasCredits, true)
  assert.equal(active.completedCount, 3)
})
