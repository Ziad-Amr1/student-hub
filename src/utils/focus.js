// Pure domain helpers for Focus / Pomodoro timer — no React/DOM dependency.
// Tested with node:test.

export const FOCUS_PRESETS = [
  { id: 'pomodoro', name: 'Pomodoro', workMinutes: 25, breakMinutes: 5 },
  { id: 'short', name: 'Sprint', workMinutes: 15, breakMinutes: 3 },
  { id: 'deep', name: 'Deep Work', workMinutes: 50, breakMinutes: 10 },
  { id: 'extended', name: 'Extended', workMinutes: 90, breakMinutes: 15 },
]

export function formatTimeLeft(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function calculateProgressPercent(timeLeftSeconds, totalSeconds) {
  if (!totalSeconds || totalSeconds <= 0) return 100
  const elapsed = totalSeconds - Math.max(0, timeLeftSeconds)
  return Math.min(100, Math.max(0, Math.round((elapsed / totalSeconds) * 100)))
}

/**
 * Calculates how many completed hours to add to a Learning Space.
 * e.g., 25 minutes = ~0.4 hours, rounded to 1 decimal place.
 */
export function minutesToStudyHours(minutes) {
  if (!minutes || minutes <= 0) return 0
  return Math.round((minutes / 60) * 10) / 10
}

/**
 * Derives stats from session history logs.
 */
export function deriveFocusStats(sessions = [], todayDateString = new Date().toISOString().split('T')[0]) {
  let todayMinutes = 0
  let todaySessions = 0
  let allTimeMinutes = 0

  for (const session of sessions) {
    const mins = Number(session.durationMinutes) || 0
    allTimeMinutes += mins

    if (session.completedAt && session.completedAt.startsWith(todayDateString)) {
      todayMinutes += mins
      todaySessions += 1
    }
  }

  return {
    todayMinutes,
    todayHours: Math.round((todayMinutes / 60) * 10) / 10,
    todaySessions,
    allTimeMinutes,
    allTimeHours: Math.round((allTimeMinutes / 60) * 10) / 10,
    totalSessionsCount: sessions.length,
  }
}
