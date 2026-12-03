import { createStore } from '../data/store.js'
import { newId } from '../utils/id.js'
import { validateAgainst } from '../utils/validate.js'
import { ValidationError } from '../utils/ValidationError.js'

const store = createStore('focus_sessions')

export const FOCUS_MODES = ['work', 'break']

export const FOCUS_SESSION_RULES = [
  {
    field: 'title',
    required: true,
    type: 'string',
    max: 160,
    message: "'title' is required and must be a non-empty string (max 160 characters).",
  },
  { field: 'mode', type: 'string', oneOf: FOCUS_MODES },
  { field: 'durationMinutes', required: true, type: 'number', min: 1, max: 600 },
  { field: 'completedAt', required: true, type: 'string' },
  { field: 'learningTitle', type: 'string', nullable: true },
  { field: 'linkedTaskId', type: 'string', nullable: true },
  { field: 'linkedLearningId', type: 'string', nullable: true },
]

function optionalText(value) {
  if (value === null || value === undefined) return null
  const trimmed = String(value).trim()
  return trimmed || null
}

function normalizeIsoTimestamp(value) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toISOString()
}

function validateExtraFields(input) {
  const errors = []
  if (input.durationMinutes !== undefined && !Number.isInteger(input.durationMinutes)) {
    errors.push("'durationMinutes' must be a whole integer.")
  }
  if (input.completedAt !== undefined && normalizeIsoTimestamp(input.completedAt) === null) {
    errors.push("'completedAt' must be a valid ISO timestamp.")
  }
  return errors
}

function buildFocusSession(input, existing = null) {
  const hasExisting = existing !== null

  const title =
    input.title !== undefined ? String(input.title).trim() : hasExisting ? existing.title : ''
  const mode = input.mode ?? (hasExisting ? existing.mode : 'work')
  const durationMinutes =
    input.durationMinutes !== undefined
      ? input.durationMinutes
      : hasExisting
        ? existing.durationMinutes
        : 25
  const completedAt =
    input.completedAt !== undefined
      ? normalizeIsoTimestamp(input.completedAt)
      : hasExisting
        ? existing.completedAt
        : new Date().toISOString()
  const learningTitle =
    input.learningTitle !== undefined
      ? optionalText(input.learningTitle)
      : hasExisting
        ? existing.learningTitle ?? null
        : null
  const linkedTaskId =
    input.linkedTaskId !== undefined
      ? optionalText(input.linkedTaskId)
      : hasExisting
        ? existing.linkedTaskId ?? null
        : null
  const linkedLearningId =
    input.linkedLearningId !== undefined
      ? optionalText(input.linkedLearningId)
      : hasExisting
        ? existing.linkedLearningId ?? null
        : null
  const id = hasExisting
    ? existing.id
    : typeof input.id === 'string' && input.id
      ? input.id
      : newId()

  return {
    id,
    mode,
    durationMinutes,
    title,
    learningTitle,
    linkedTaskId,
    linkedLearningId,
    completedAt,
  }
}

function fromStored(row) {
  return {
    id: row.id,
    mode: row.mode,
    durationMinutes: row.durationMinutes,
    title: row.title,
    learningTitle: row.learningTitle ?? null,
    linkedTaskId: row.linkedTaskId ?? null,
    linkedLearningId: row.linkedLearningId ?? null,
    completedAt: row.completedAt,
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
  const ruleErrors = validateAgainst(FOCUS_SESSION_RULES, input, { partial: false })
  const extraErrors = validateExtraFields(input)
  const errors = [...ruleErrors, ...extraErrors]
  if (errors.length > 0) throw new ValidationError(errors)

  const record = buildFocusSession(input)
  if (record.id) {
    const existing = findById(record.id)
    if (existing) return existing
  }

  return store.insert(record)
}

export function update(id, input) {
  const ruleErrors = validateAgainst(FOCUS_SESSION_RULES, input, { partial: true })
  const extraErrors = validateExtraFields(input)
  const errors = [...ruleErrors, ...extraErrors]
  if (errors.length > 0) throw new ValidationError(errors)

  const existing = store.findById(id)
  if (!existing) return null

  const updated = buildFocusSession(input, existing)
  return store.update(id, updated)
}

export function remove(id) {
  return store.remove(id)
}

export function removeAll() {
  return store.removeAll()
}
