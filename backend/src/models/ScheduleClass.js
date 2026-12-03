import { createStore } from '../data/store.js'
import { newId } from '../utils/id.js'
import { validateAgainst } from '../utils/validate.js'
import { ValidationError } from '../utils/ValidationError.js'

const store = createStore('schedule_classes')

export const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
export const CLASS_TYPES = ['lecture', 'lab', 'tutorial', 'seminar', 'exam']
export const COLORS = ['blue', 'emerald', 'purple', 'amber', 'rose']

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

export const SCHEDULE_CLASS_RULES = [
  {
    field: 'title',
    required: true,
    type: 'string',
    max: 120,
    message: "'title' is required and must be a non-empty string (max 120 characters).",
  },
  { field: 'day', required: true, type: 'string', oneOf: DAYS },
  { field: 'startTime', required: true, type: 'string' },
  { field: 'endTime', required: true, type: 'string' },
  { field: 'location', type: 'string', max: 120, nullable: true },
  { field: 'instructor', type: 'string', max: 120, nullable: true },
  { field: 'type', type: 'string', oneOf: CLASS_TYPES },
  { field: 'color', type: 'string', oneOf: COLORS },
  { field: 'learningId', type: 'string', nullable: true },
]

function optionalText(value) {
  if (value === null || value === undefined) return null
  const trimmed = String(value).trim()
  return trimmed || null
}

function validateTimes(input, existing = null) {
  const errors = []
  if (input.startTime !== undefined && !TIME_PATTERN.test(String(input.startTime))) {
    errors.push("'startTime' must be a valid HH:MM 24-hour time.")
  }
  if (input.endTime !== undefined && !TIME_PATTERN.test(String(input.endTime))) {
    errors.push("'endTime' must be a valid HH:MM 24-hour time.")
  }
  if (errors.length === 0) {
    const start = input.startTime !== undefined ? input.startTime : existing?.startTime
    const end = input.endTime !== undefined ? input.endTime : existing?.endTime
    if (start && end && end <= start) {
      errors.push("'endTime' must be later than 'startTime'.")
    }
  }
  return errors
}

function buildScheduleClass(input, existing = null) {
  const hasExisting = existing !== null
  const now = new Date().toISOString()

  const title =
    input.title !== undefined ? String(input.title).trim() : hasExisting ? existing.title : ''
  const day = input.day ?? (hasExisting ? existing.day : 'monday')
  const startTime = input.startTime ?? (hasExisting ? existing.startTime : '09:00')
  const endTime = input.endTime ?? (hasExisting ? existing.endTime : '10:00')
  const location =
    input.location !== undefined
      ? optionalText(input.location)
      : hasExisting
        ? existing.location ?? null
        : null
  const instructor =
    input.instructor !== undefined
      ? optionalText(input.instructor)
      : hasExisting
        ? existing.instructor ?? null
        : null
  const type = input.type ?? (hasExisting ? existing.type : 'lecture')
  const color = input.color ?? (hasExisting ? existing.color : 'blue')
  const learningId =
    input.learningId !== undefined
      ? optionalText(input.learningId)
      : hasExisting
        ? existing.learningId ?? null
        : null
  const id = hasExisting
    ? existing.id
    : typeof input.id === 'string' && input.id
      ? input.id
      : newId()
  const createdAt = hasExisting ? existing.createdAt : now
  const updatedAt = hasExisting ? now : existing?.updatedAt || now

  return {
    id,
    title,
    day,
    startTime,
    endTime,
    location,
    instructor,
    type,
    color,
    learningId,
    createdAt,
    updatedAt,
  }
}

function fromStored(row) {
  return {
    id: row.id,
    title: row.title,
    day: row.day,
    startTime: row.startTime,
    endTime: row.endTime,
    location: row.location ?? null,
    instructor: row.instructor ?? null,
    type: row.type,
    color: row.color,
    learningId: row.learningId ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function findAll() {
  return store.findAll().map(fromStored)
}

export function findById(id) {
  const row = store.findById(id)
  return row ? fromStored(row) : null
}

export function create(input) {
  const ruleErrors = validateAgainst(SCHEDULE_CLASS_RULES, input, { partial: false })
  const timeErrors = ruleErrors.length === 0 ? validateTimes(input) : []
  const errors = [...ruleErrors, ...timeErrors]
  if (errors.length > 0) throw new ValidationError(errors)

  const record = buildScheduleClass(input)
  if (record.id) {
    const existing = findById(record.id)
    if (existing) return existing
  }

  return store.insert(record)
}

export function update(id, input) {
  const ruleErrors = validateAgainst(SCHEDULE_CLASS_RULES, input, { partial: true })
  if (ruleErrors.length > 0) throw new ValidationError(ruleErrors)

  const existing = store.findById(id)
  if (!existing) return null

  const timeErrors = validateTimes(input, existing)
  if (timeErrors.length > 0) throw new ValidationError(timeErrors)

  const updated = buildScheduleClass(input, existing)
  return store.update(id, updated)
}

export function remove(id) {
  return store.remove(id)
}
