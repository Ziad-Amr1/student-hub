// Pure calendar utilities for Student Hub — no React/DOM dependency.
// Follows ARCHITECTURE.md: pure domain helpers tested with node:test.
import { parseDueDate, isIncompleteStatus, localDayNumber } from './dueDate.js'

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function padZero(num) {
  return String(num).padStart(2, '0')
}

export function formatDateKey(date) {
  if (!date || Number.isNaN(date.getTime())) return ''
  const y = date.getFullYear()
  const m = padZero(date.getMonth() + 1)
  const d = padZero(date.getDate())
  return `${y}-${m}-${d}`
}

export function parseDateKey(key) {
  if (!key || typeof key !== 'string') return null
  const parts = key.split('-')
  if (parts.length !== 3) return null
  const y = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10) - 1
  const d = parseInt(parts[2], 10)
  const date = new Date(y, m, d)
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m ||
    date.getDate() !== d
  ) {
    return null
  }
  return date
}

/**
 * Returns the calendar grid days for a given year and month (0-11).
 * Always starts on Monday and ends on Sunday, padding leading and trailing days.
 */
export function getMonthGrid(year, month, today = new Date()) {
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const totalDays = lastDay.getDate()

  // getDay(): 0 is Sunday, 1 is Monday... convert so Monday is 0 and Sunday is 6
  let firstDayIndex = firstDay.getDay() - 1
  if (firstDayIndex === -1) firstDayIndex = 6

  const todayKey = formatDateKey(today)
  const days = []

  // Leading days from previous month
  const prevMonthLastDay = new Date(year, month, 0).getDate()
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const d = prevMonthLastDay - i
    const date = new Date(year, month - 1, d)
    days.push({
      date,
      dateKey: formatDateKey(date),
      dayNumber: d,
      isCurrentMonth: false,
      isToday: formatDateKey(date) === todayKey,
    })
  }

  // Days of current month
  for (let d = 1; d <= totalDays; d++) {
    const date = new Date(year, month, d)
    days.push({
      date,
      dateKey: formatDateKey(date),
      dayNumber: d,
      isCurrentMonth: true,
      isToday: formatDateKey(date) === todayKey,
    })
  }

  // Trailing days from next month to complete the 7-column grid
  const remainingCells = (7 - (days.length % 7)) % 7
  for (let d = 1; d <= remainingCells; d++) {
    const date = new Date(year, month + 1, d)
    days.push({
      date,
      dateKey: formatDateKey(date),
      dayNumber: d,
      isCurrentMonth: false,
      isToday: formatDateKey(date) === todayKey,
    })
  }

  return days
}

/**
 * Groups a collection of tasks by their due dateKey (YYYY-MM-DD).
 * Also flags overdue tasks relative to today.
 */
export function groupTasksByDate(tasks = [], today = new Date()) {
  const byDate = {}
  const undated = []
  const overdue = []
  const todayDayNum = localDayNumber(today)

  for (const task of tasks) {
    if (!task.dueDate) {
      undated.push(task)
      continue
    }

    const due = parseDueDate(task.dueDate)
    if (!due) {
      undated.push(task)
      continue
    }

    const key = formatDateKey(due)
    if (!byDate[key]) {
      byDate[key] = []
    }
    byDate[key].push(task)

    // Check if task is overdue
    const taskDayNum = localDayNumber(due)
    if (isIncompleteStatus(task.status) && taskDayNum < todayDayNum) {
      overdue.push(task)
    }
  }

  return { byDate, undated, overdue }
}

/**
 * Formats Month + Year, e.g. "November 2026"
 */
export function formatMonthYear(year, month) {
  const date = new Date(year, month, 1)
  return date.toLocaleString('default', { month: 'long', year: 'numeric' })
}
