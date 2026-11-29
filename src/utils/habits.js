/**
 * Daily Study Habits & Attendance Tracker utilities for Huby
 */

export const HABIT_CATEGORIES = [
  { value: 'study', label: 'Study & Focus', color: 'blue' },
  { value: 'attendance', label: 'Lecture Attendance', color: 'emerald' },
  { value: 'reading', label: 'Reading & Lit', color: 'purple' },
  { value: 'health', label: 'Health & Wellness', color: 'rose' },
]

export const DEFAULT_HABITS = [
  {
    id: 'habit-1',
    title: 'Attend all scheduled lectures & labs',
    category: 'attendance',
    frequency: 'weekdays',
    targetDaysPerWeek: 5,
    completedDates: {},
    createdAt: '2026-11-01',
  },
  {
    id: 'habit-2',
    title: 'Deep study session (50m Pomodoro)',
    category: 'study',
    frequency: 'daily',
    targetDaysPerWeek: 7,
    completedDates: {},
    createdAt: '2026-11-01',
  },
  {
    id: 'habit-3',
    title: 'Review lecture notes before evening',
    category: 'study',
    frequency: 'weekdays',
    targetDaysPerWeek: 5,
    completedDates: {},
    createdAt: '2026-11-01',
  },
  {
    id: 'habit-4',
    title: 'Read 20 pages of textbook / paper',
    category: 'reading',
    frequency: 'daily',
    targetDaysPerWeek: 6,
    completedDates: {},
    createdAt: '2026-11-01',
  },
  {
    id: 'habit-5',
    title: 'Stay hydrated & 30m physical movement',
    category: 'health',
    frequency: 'daily',
    targetDaysPerWeek: 7,
    completedDates: {},
    createdAt: '2026-11-01',
  },
]

/**
 * Returns YYYY-MM-DD for a given date
 */
export function getIsoDateKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Checks if habit is completed on a specific ISO date
 */
export function isHabitCompletedOn(habit, isoDate) {
  return Boolean(habit?.completedDates && habit.completedDates[isoDate])
}

/**
 * Calculates current consecutive streak (in days) ending today or yesterday
 */
export function calculateStreak(completedDates = {}, today = new Date()) {
  const todayKey = getIsoDateKey(today)
  const isDoneToday = Boolean(completedDates[todayKey])

  let count = 0
  const d = new Date(today)

  if (!isDoneToday) {
    // If not completed today, check if yesterday was completed
    d.setDate(d.getDate() - 1)
    const yesterdayKey = getIsoDateKey(d)
    if (!completedDates[yesterdayKey]) {
      return 0
    }
  }

  // Count backwards day by day
  while (true) {
    const key = getIsoDateKey(d)
    if (completedDates[key]) {
      count += 1
      d.setDate(d.getDate() - 1)
    } else {
      break
    }
  }

  return count
}

/**
 * Generates array of the last N date objects leading up to today
 */
export function getLastNDays(n = 7, today = new Date()) {
  const days = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    days.push({
      date: d,
      iso: getIsoDateKey(d),
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: d.getDate(),
      isToday: i === 0,
    })
  }
  return days
}

/**
 * Calculates today's summary metrics across all active habits
 */
export function deriveHabitsSummary(habits = [], today = new Date()) {
  const todayKey = getIsoDateKey(today)
  const total = habits.length

  if (total === 0) {
    return { total: 0, completedToday: 0, percentToday: 0, bestStreak: 0, totalCompletions: 0 }
  }

  let completedToday = 0
  let bestStreak = 0
  let totalCompletions = 0

  habits.forEach((h) => {
    if (h.completedDates?.[todayKey]) {
      completedToday += 1
    }
    const streak = calculateStreak(h.completedDates, today)
    if (streak > bestStreak) bestStreak = streak

    const allKeys = Object.keys(h.completedDates || {}).filter((k) => h.completedDates[k])
    totalCompletions += allKeys.length
  })

  const percentToday = Math.round((completedToday / total) * 100)

  return {
    total,
    completedToday,
    percentToday,
    bestStreak,
    totalCompletions,
  }
}
