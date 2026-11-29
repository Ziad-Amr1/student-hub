/**
 * Weekly Class Schedule & Timetable utilities for Huby
 */

export const DAYS_OF_WEEK = [
  { key: 'monday', short: 'Mon', label: 'Monday', index: 1 },
  { key: 'tuesday', short: 'Tue', label: 'Tuesday', index: 2 },
  { key: 'wednesday', short: 'Wed', label: 'Wednesday', index: 3 },
  { key: 'thursday', short: 'Thu', label: 'Thursday', index: 4 },
  { key: 'friday', short: 'Fri', label: 'Friday', index: 5 },
  { key: 'saturday', short: 'Sat', label: 'Saturday', index: 6 },
  { key: 'sunday', short: 'Sun', label: 'Sunday', index: 0 },
]

export const CLASS_TYPES = [
  { value: 'lecture', label: 'Lecture' },
  { value: 'lab', label: 'Lab' },
  { value: 'tutorial', label: 'Tutorial' },
  { value: 'seminar', label: 'Seminar' },
  { value: 'exam', label: 'Exam' },
]

export const CLASS_COLORS = [
  { value: 'blue', label: 'Blue', border: 'border-blue-500/30', bg: 'bg-blue-500/10', text: 'text-blue-600 dark:text-blue-400', dot: 'bg-blue-500' },
  { value: 'emerald', label: 'Green', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  { value: 'purple', label: 'Purple', border: 'border-purple-500/30', bg: 'bg-purple-500/10', text: 'text-purple-600 dark:text-purple-400', dot: 'bg-purple-500' },
  { value: 'amber', label: 'Amber', border: 'border-amber-500/30', bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
  { value: 'rose', label: 'Rose', border: 'border-rose-500/30', bg: 'bg-rose-500/10', text: 'text-rose-600 dark:text-rose-400', dot: 'bg-rose-500' },
]

export const DEFAULT_SCHEDULE = [
  {
    id: 'cls-1',
    title: 'Data Structures & Algorithms',
    day: 'monday',
    startTime: '09:00',
    endTime: '10:30',
    location: 'Hall B - Room 204',
    instructor: 'Dr. Alan Turing',
    type: 'lecture',
    color: 'blue',
  },
  {
    id: 'cls-2',
    title: 'Operating Systems Lab',
    day: 'monday',
    startTime: '13:00',
    endTime: '15:00',
    location: 'Computer Lab 3',
    instructor: 'Eng. Linus Torvalds',
    type: 'lab',
    color: 'emerald',
  },
  {
    id: 'cls-3',
    title: 'Linear Algebra & Matrices',
    day: 'tuesday',
    startTime: '10:00',
    endTime: '11:30',
    location: 'Science Building 101',
    instructor: 'Prof. Gauss',
    type: 'lecture',
    color: 'purple',
  },
  {
    id: 'cls-4',
    title: 'Web Architecture Tutorial',
    day: 'wednesday',
    startTime: '11:00',
    endTime: '12:30',
    location: 'Room 412',
    instructor: 'Dr. Tim Berners-Lee',
    type: 'tutorial',
    color: 'amber',
  },
  {
    id: 'cls-5',
    title: 'Database Management Systems',
    day: 'thursday',
    startTime: '09:30',
    endTime: '11:00',
    location: 'Hall A - Room 102',
    instructor: 'Dr. Edgar Codd',
    type: 'lecture',
    color: 'rose',
  },
]

/**
 * Converts "HH:MM" (24h) to total minutes from midnight
 */
export function timeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return 0
  const [h, m] = timeStr.split(':').map((s) => parseInt(s, 10) || 0)
  return h * 60 + m
}

/**
 * Formats "HH:MM" to 12-hour human time (e.g., "9:00 AM", "2:30 PM")
 */
export function formatTime12h(timeStr) {
  if (!timeStr) return ''
  const [hStr, mStr] = timeStr.split(':')
  let h = parseInt(hStr, 10) || 0
  const m = parseInt(mStr, 10) || 0
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  const minPad = m < 10 ? `0${m}` : m
  return `${h}:${minPad} ${ampm}`
}

/**
 * Formats time range e.g. "9:00 AM – 10:30 AM"
 */
export function formatTimeRange(startTime, endTime) {
  return `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`
}

/**
 * Sorts an array of class objects by day of week then startTime
 */
export function sortClasses(classes) {
  const dayOrder = { monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 7 }
  return [...classes].sort((a, b) => {
    const orderDiff = (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99)
    if (orderDiff !== 0) return orderDiff
    return timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  })
}

/**
 * Groups classes by day key
 */
export function groupClassesByDay(classes) {
  const map = {}
  DAYS_OF_WEEK.forEach((d) => {
    map[d.key] = []
  })
  classes.forEach((cls) => {
    if (map[cls.day]) {
      map[cls.day].push(cls)
    }
  })
  // sort each day by time
  Object.keys(map).forEach((d) => {
    map[d].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
  })
  return map
}

/**
 * Returns the current day key ('monday', 'tuesday', etc.) based on a Date object
 */
export function getDayKeyFromDate(date = new Date()) {
  const dayIdx = date.getDay() // 0 = Sun, 1 = Mon, ...
  const match = DAYS_OF_WEEK.find((d) => d.index === dayIdx)
  return match ? match.key : 'monday'
}

/**
 * Finds upcoming classes for today after a given time string (defaults to current time)
 */
export function getUpcomingClassesToday(classes, now = new Date()) {
  const currentDay = getDayKeyFromDate(now)
  const currentMinutes = now.getHours() * 60 + now.getMinutes()

  return classes
    .filter((cls) => cls.day === currentDay && timeToMinutes(cls.endTime) > currentMinutes)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
}

/**
 * Checks if two time intervals overlap on the same day
 */
export function hasTimeConflict(clsA, clsB) {
  if (clsA.id && clsB.id && clsA.id === clsB.id) return false
  if (clsA.day !== clsB.day) return false

  const startA = timeToMinutes(clsA.startTime)
  const endA = timeToMinutes(clsA.endTime)
  const startB = timeToMinutes(clsB.startTime)
  const endB = timeToMinutes(clsB.endTime)

  return Math.max(startA, startB) < Math.min(endA, endB)
}
