import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  getIsoDateKey,
  isHabitCompletedOn,
  calculateStreak,
  getLastNDays,
  deriveHabitsSummary,
} from '../utils/habits.js'

describe('habits utils', () => {
  it('formats dates to ISO YYYY-MM-DD keys', () => {
    const d = new Date(2026, 10, 30) // Nov 30 2026
    assert.equal(getIsoDateKey(d), '2026-11-30')
  })

  it('verifies if habit is completed on date', () => {
    const habit = { completedDates: { '2026-11-30': true, '2026-11-29': false } }
    assert.equal(isHabitCompletedOn(habit, '2026-11-30'), true)
    assert.equal(isHabitCompletedOn(habit, '2026-11-29'), false)
    assert.equal(isHabitCompletedOn(habit, '2026-11-28'), false)
  })

  it('calculates streaks accurately including today and yesterday', () => {
    const today = new Date(2026, 10, 30) // Nov 30

    // Streak active through today: Nov 30, Nov 29, Nov 28
    const dates1 = {
      '2026-11-30': true,
      '2026-11-29': true,
      '2026-11-28': true,
      '2026-11-26': true, // break on 27th
    }
    assert.equal(calculateStreak(dates1, today), 3)

    // Not yet completed today, but completed yesterday (Nov 29, Nov 28)
    const dates2 = {
      '2026-11-29': true,
      '2026-11-28': true,
    }
    assert.equal(calculateStreak(dates2, today), 2)

    // Neither today nor yesterday completed -> streak is 0
    const dates3 = {
      '2026-11-28': true,
    }
    assert.equal(calculateStreak(dates3, today), 0)
  })

  it('generates last N days array correctly', () => {
    const today = new Date(2026, 10, 30)
    const days = getLastNDays(7, today)
    assert.equal(days.length, 7)
    assert.equal(days[6].iso, '2026-11-30')
    assert.equal(days[6].isToday, true)
    assert.equal(days[0].iso, '2026-11-24')
  })

  it('derives habits summary metrics', () => {
    const today = new Date(2026, 10, 30)
    const habits = [
      { id: '1', completedDates: { '2026-11-30': true, '2026-11-29': true } },
      { id: '2', completedDates: { '2026-11-30': true } },
      { id: '3', completedDates: { '2026-11-28': true } },
    ]
    const summary = deriveHabitsSummary(habits, today)
    assert.equal(summary.total, 3)
    assert.equal(summary.completedToday, 2)
    assert.equal(summary.percentToday, 67)
    assert.equal(summary.bestStreak, 2)
    assert.equal(summary.totalCompletions, 4)
  })
})
