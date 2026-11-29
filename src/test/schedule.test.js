import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  timeToMinutes,
  formatTime12h,
  formatTimeRange,
  sortClasses,
  groupClassesByDay,
  getDayKeyFromDate,
  getUpcomingClassesToday,
  hasTimeConflict,
  DEFAULT_SCHEDULE,
} from '../utils/schedule.js'

describe('schedule utils', () => {
  it('converts time strings to minutes from midnight', () => {
    assert.equal(timeToMinutes('00:00'), 0)
    assert.equal(timeToMinutes('09:30'), 570)
    assert.equal(timeToMinutes('14:15'), 855)
    assert.equal(timeToMinutes('23:59'), 1439)
    assert.equal(timeToMinutes(null), 0)
  })

  it('formats 24h string to friendly 12h representation', () => {
    assert.equal(formatTime12h('09:00'), '9:00 AM')
    assert.equal(formatTime12h('12:00'), '12:00 PM')
    assert.equal(formatTime12h('13:30'), '1:30 PM')
    assert.equal(formatTime12h('00:15'), '12:15 AM')
    assert.equal(formatTimeRange('09:00', '10:30'), '9:00 AM – 10:30 AM')
  })

  it('sorts classes by day then start time', () => {
    const sorted = sortClasses(DEFAULT_SCHEDULE)
    assert.equal(sorted[0].day, 'monday')
    assert.equal(sorted[0].startTime, '09:00')
    assert.equal(sorted[1].day, 'monday')
    assert.equal(sorted[1].startTime, '13:00')
    assert.equal(sorted[sorted.length - 1].day, 'thursday')
  })

  it('groups classes by day of week', () => {
    const grouped = groupClassesByDay(DEFAULT_SCHEDULE)
    assert.equal(grouped.monday.length, 2)
    assert.equal(grouped.tuesday.length, 1)
    assert.equal(grouped.wednesday.length, 1)
    assert.equal(grouped.thursday.length, 1)
    assert.equal(grouped.friday.length, 0)
  })

  it('accurately detects time conflicts on the same day', () => {
    const c1 = { id: '1', day: 'monday', startTime: '09:00', endTime: '10:30' }
    const c2 = { id: '2', day: 'monday', startTime: '10:00', endTime: '11:00' } // overlap
    const c3 = { id: '3', day: 'monday', startTime: '10:30', endTime: '12:00' } // adjacent, no overlap
    const c4 = { id: '4', day: 'tuesday', startTime: '09:00', endTime: '10:30' } // different day

    assert.equal(hasTimeConflict(c1, c2), true)
    assert.equal(hasTimeConflict(c1, c3), false)
    assert.equal(hasTimeConflict(c1, c4), false)
    assert.equal(hasTimeConflict(c1, c1), false) // same id
  })

  it('derives correct upcoming classes for today', () => {
    // Mock Monday at 10:00 AM
    const mondayMorning = new Date('2026-11-30T10:00:00') // Note: 2026-11-30 is a Monday
    assert.equal(getDayKeyFromDate(mondayMorning), 'monday')

    const upcoming = getUpcomingClassesToday(DEFAULT_SCHEDULE, mondayMorning)
    // cls-1 ends at 10:30 (so still running/ends in future)
    // cls-2 starts at 13:00 (upcoming)
    assert.equal(upcoming.length, 2)
    assert.equal(upcoming[0].id, 'cls-1')
    assert.equal(upcoming[1].id, 'cls-2')

    // Mock Monday at 14:00 (cls-1 finished, cls-2 finishes at 15:00)
    const mondayAfternoon = new Date('2026-11-30T14:00:00')
    const upcomingAfternoon = getUpcomingClassesToday(DEFAULT_SCHEDULE, mondayAfternoon)
    assert.equal(upcomingAfternoon.length, 1)
    assert.equal(upcomingAfternoon[0].id, 'cls-2')
  })
})
