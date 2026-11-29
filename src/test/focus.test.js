import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatTimeLeft,
  calculateProgressPercent,
  minutesToStudyHours,
  deriveFocusStats,
  FOCUS_PRESETS,
} from '../utils/focus.js'

test('formatTimeLeft formats seconds into mm:ss', () => {
  assert.equal(formatTimeLeft(1500), '25:00')
  assert.equal(formatTimeLeft(59), '00:59')
  assert.equal(formatTimeLeft(0), '00:00')
  assert.equal(formatTimeLeft(-5), '00:00')
})

test('calculateProgressPercent computes 0-100 percentage', () => {
  assert.equal(calculateProgressPercent(1500, 1500), 0) // At start
  assert.equal(calculateProgressPercent(750, 1500), 50)  // Halfway
  assert.equal(calculateProgressPercent(0, 1500), 100)  // Finished
})

test('minutesToStudyHours converts minutes to decimal study hours', () => {
  assert.equal(minutesToStudyHours(30), 0.5)
  assert.equal(minutesToStudyHours(60), 1.0)
  assert.equal(minutesToStudyHours(25), 0.4)
  assert.equal(minutesToStudyHours(0), 0)
})

test('deriveFocusStats aggregates today and all-time stats', () => {
  const sessions = [
    { durationMinutes: 25, completedAt: '2026-11-30T10:00:00.000Z' },
    { durationMinutes: 50, completedAt: '2026-11-30T14:00:00.000Z' },
    { durationMinutes: 25, completedAt: '2026-11-29T10:00:00.000Z' },
  ]

  const stats = deriveFocusStats(sessions, '2026-11-30')
  assert.equal(stats.todayMinutes, 75)
  assert.equal(stats.todayHours, 1.3)
  assert.equal(stats.todaySessions, 2)
  assert.equal(stats.allTimeMinutes, 100)
  assert.equal(stats.totalSessionsCount, 3)
})
