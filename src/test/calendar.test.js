import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatDateKey,
  parseDateKey,
  getMonthGrid,
  groupTasksByDate,
  formatMonthYear,
  WEEKDAYS,
} from '../utils/calendar.js'

test('formatDateKey formats YYYY-MM-DD correctly', () => {
  const d = new Date(2026, 10, 30) // November 30, 2026
  assert.equal(formatDateKey(d), '2026-11-30')
  assert.equal(formatDateKey(null), '')
})

test('parseDateKey parses valid YYYY-MM-DD and rejects invalid ones', () => {
  const parsed = parseDateKey('2026-11-30')
  assert.ok(parsed)
  assert.equal(parsed.getFullYear(), 2026)
  assert.equal(parsed.getMonth(), 10)
  assert.equal(parsed.getDate(), 30)

  assert.equal(parseDateKey('2026-02-30'), null) // Invalid day
  assert.equal(parseDateKey('not-a-date'), null)
  assert.equal(parseDateKey(''), null)
})

test('getMonthGrid builds 7-column grid starting on Monday', () => {
  // November 2026 starts on Sunday (index 6)
  const grid = getMonthGrid(2026, 10, new Date(2026, 10, 15))
  assert.equal(grid.length % 7, 0)
  assert.ok(grid.length >= 28 && grid.length <= 42)

  // Every cell has required properties
  for (const cell of grid) {
    assert.ok(typeof cell.dayNumber === 'number')
    assert.ok(typeof cell.dateKey === 'string')
    assert.ok(typeof cell.isCurrentMonth === 'boolean')
    assert.ok(typeof cell.isToday === 'boolean')
  }

  // Check today identification
  const todayCell = grid.find((c) => c.dateKey === '2026-11-15')
  assert.ok(todayCell)
  assert.equal(todayCell.isToday, true)
})

test('groupTasksByDate organizes tasks by date, catches undated and overdue', () => {
  const today = new Date(2026, 10, 15) // 2026-11-15
  const tasks = [
    { id: '1', title: 'Task 1', dueDate: '2026-11-15', status: 'unstarted' },
    { id: '2', title: 'Task 2', dueDate: '2026-11-15', status: 'done' },
    { id: '3', title: 'Task 3', dueDate: '2026-11-10', status: 'in-progress' }, // Overdue
    { id: '4', title: 'Task 4', dueDate: '2026-11-10', status: 'done' }, // Past but done (not overdue)
    { id: '5', title: 'Task 5', dueDate: '2026-11-20', status: 'unstarted' }, // Future
    { id: '6', title: 'Task 6', dueDate: null, status: 'unstarted' }, // Undated
  ]

  const { byDate, undated, overdue } = groupTasksByDate(tasks, today)

  assert.equal(byDate['2026-11-15'].length, 2)
  assert.equal(byDate['2026-11-20'].length, 1)
  assert.equal(undated.length, 1)
  assert.equal(undated[0].id, '6')

  // Overdue check
  assert.equal(overdue.length, 1)
  assert.equal(overdue[0].id, '3')
})

test('formatMonthYear formats month and year string', () => {
  const formatted = formatMonthYear(2026, 10)
  assert.ok(formatted.toLowerCase().includes('november'))
  assert.ok(formatted.includes('2026'))
})
