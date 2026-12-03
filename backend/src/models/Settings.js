import { createStore } from '../data/store.js'
import { validateAgainst } from '../utils/validate.js'
import { ValidationError } from '../utils/ValidationError.js'
import {
  DEFAULT_ENABLED_FEATURES,
  normalizeEnabledFeatures,
  validateFeatureDependencies,
} from '../../../shared/features.js'

const store = createStore('app_settings')
const SETTINGS_ID = 'settings'

export const SUPPORTED_LANGUAGES = ['system', 'en', 'ar']
export const SUPPORTED_THEMES = ['system', 'light', 'dark']
export const SUPPORTED_FONTS = ['default', 'arabic', 'editorial', 'mono']
export const SUPPORTED_FONT_SIZES = ['sm', 'md', 'lg']

export const DEFAULT_SETTINGS = Object.freeze({
  language: 'system',
  theme: 'system',
  font: 'default',
  fontSize: 'md',
  onboardingCompleted: false,
  enabledFeatures: { ...DEFAULT_ENABLED_FEATURES },
  dashboardLayout: [],
  moduleConfigs: {},
})

export const SETTINGS_RULES = [
  { field: 'language', type: 'string', oneOf: SUPPORTED_LANGUAGES },
  { field: 'theme', type: 'string', oneOf: SUPPORTED_THEMES },
  { field: 'font', type: 'string', oneOf: SUPPORTED_FONTS },
  { field: 'fontSize', type: 'string', oneOf: SUPPORTED_FONT_SIZES },
  { field: 'onboardingCompleted', type: 'boolean' },
]

function fromStored(row) {
  return {
    language: SUPPORTED_LANGUAGES.includes(row.language) ? row.language : DEFAULT_SETTINGS.language,
    theme: SUPPORTED_THEMES.includes(row.theme) ? row.theme : DEFAULT_SETTINGS.theme,
    font: SUPPORTED_FONTS.includes(row.font) ? row.font : DEFAULT_SETTINGS.font,
    fontSize: SUPPORTED_FONT_SIZES.includes(row.fontSize) ? row.fontSize : DEFAULT_SETTINGS.fontSize,
    onboardingCompleted: Boolean(row.onboardingCompleted),
    enabledFeatures: normalizeEnabledFeatures(row.enabledFeatures),
    dashboardLayout: Array.isArray(row.dashboardLayout) ? row.dashboardLayout : [],
    moduleConfigs:
      row.moduleConfigs && typeof row.moduleConfigs === 'object' && !Array.isArray(row.moduleConfigs)
        ? row.moduleConfigs
        : {},
    updatedAt: row.updatedAt || undefined,
  }
}

function validateJsonFields(input) {
  const errors = []
  if (input.enabledFeatures !== undefined) {
    const val = input.enabledFeatures
    if (!val || typeof val !== 'object' || Array.isArray(val)) {
      errors.push("'enabledFeatures' must be a plain object mapping feature IDs to booleans.")
    } else {
      for (const [key, flag] of Object.entries(val)) {
        if (typeof flag !== 'boolean') {
          errors.push(`'enabledFeatures.${key}' must be a boolean.`)
        }
      }
    }
  }
  if (input.dashboardLayout !== undefined && !Array.isArray(input.dashboardLayout)) {
    errors.push("'dashboardLayout' must be an array.")
  }
  if (input.moduleConfigs !== undefined) {
    const val = input.moduleConfigs
    if (!val || typeof val !== 'object' || Array.isArray(val)) {
      errors.push("'moduleConfigs' must be an object.")
    }
  }
  return errors
}

/**
 * Returns the current singleton settings normalized with defaults.
 * Never writes on read so fresh installations do not fail or mutate on GET.
 */
export function get() {
  const row = store.findById(SETTINGS_ID)
  if (!row) {
    return {
      ...DEFAULT_SETTINGS,
      enabledFeatures: { ...DEFAULT_ENABLED_FEATURES },
      dashboardLayout: [],
      moduleConfigs: {},
    }
  }
  return fromStored(row)
}

/**
 * Validates and persists settings updates into the singleton `app_settings` row.
 * Partial updates preserve existing moduleConfigs, dashboardLayout, and untouched fields.
 */
export function upsert(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError(['Settings payload must be a JSON object.'])
  }

  const ruleErrors = validateAgainst(SETTINGS_RULES, input, { partial: true })
  const jsonErrors = validateJsonFields(input)
  const allErrors = [...ruleErrors, ...jsonErrors]
  if (allErrors.length > 0) throw new ValidationError(allErrors)

  const existingRow = store.findById(SETTINGS_ID)
  const existing = existingRow ? fromStored(existingRow) : get()

  const mergedEnabledFeatures =
    input.enabledFeatures !== undefined
      ? normalizeEnabledFeatures({
          ...existing.enabledFeatures,
          ...input.enabledFeatures,
        })
      : existing.enabledFeatures

  const depCheck = validateFeatureDependencies(mergedEnabledFeatures)
  if (!depCheck.valid) {
    throw new ValidationError(depCheck.errors)
  }

  const nextRecord = {
    language: input.language ?? existing.language,
    theme: input.theme ?? existing.theme,
    font: input.font ?? existing.font,
    fontSize: input.fontSize ?? existing.fontSize,
    onboardingCompleted:
      input.onboardingCompleted !== undefined
        ? Boolean(input.onboardingCompleted)
        : existing.onboardingCompleted,
    enabledFeatures: mergedEnabledFeatures,
    dashboardLayout:
      input.dashboardLayout !== undefined ? input.dashboardLayout : existing.dashboardLayout,
    moduleConfigs:
      input.moduleConfigs !== undefined
        ? { ...existing.moduleConfigs, ...input.moduleConfigs }
        : existing.moduleConfigs,
    updatedAt: new Date().toISOString(),
  }

  if (existingRow) {
    store.update(SETTINGS_ID, nextRecord)
  } else {
    store.insert({ id: SETTINGS_ID, ...nextRecord })
  }

  return fromStored({ id: SETTINGS_ID, ...nextRecord })
}
