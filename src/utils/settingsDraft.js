import {
  DEFAULT_ENABLED_FEATURES,
  normalizeEnabledFeatures,
  validateFeatureDependencies,
} from '../../shared/features.js'

export const SUPPORTED_LANGUAGES = Object.freeze(['system', 'en', 'ar'])
export const SUPPORTED_THEMES = Object.freeze(['system', 'light', 'dark'])
export const SUPPORTED_FONTS = Object.freeze(['default', 'arabic', 'editorial', 'mono'])
export const SUPPORTED_FONT_SIZES = Object.freeze(['sm', 'md', 'lg'])

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function deepClone(value) {
  if (Array.isArray(value)) {
    return value.map((item) => deepClone(item))
  }
  if (isPlainObject(value)) {
    const out = {}
    for (const key of Object.keys(value)) {
      if (value[key] !== undefined) {
        out[key] = deepClone(value[key])
      }
    }
    return out
  }
  return value
}

/**
 * Produces a deeply cloned, canonical settings object with only persisted
 * preference fields (excluding volatile metadata like `id` and `updatedAt`).
 */
export function normalizeSettings(input) {
  const src = isPlainObject(input) ? input : {}

  return {
    language: SUPPORTED_LANGUAGES.includes(src.language) ? src.language : 'system',
    theme: SUPPORTED_THEMES.includes(src.theme) ? src.theme : 'system',
    font: SUPPORTED_FONTS.includes(src.font) ? src.font : 'default',
    fontSize: SUPPORTED_FONT_SIZES.includes(src.fontSize) ? src.fontSize : 'md',
    onboardingCompleted: Boolean(src.onboardingCompleted),
    enabledFeatures: normalizeEnabledFeatures(
      isPlainObject(src.enabledFeatures) ? src.enabledFeatures : DEFAULT_ENABLED_FEATURES
    ),
    dashboardLayout: Array.isArray(src.dashboardLayout) ? deepClone(src.dashboardLayout) : [],
    moduleConfigs: isPlainObject(src.moduleConfigs) ? deepClone(src.moduleConfigs) : {},
  }
}

/**
 * Deterministically serializes JSON-compatible values with object keys sorted
 * recursively so key ordering never affects equality comparisons.
 */
export function stableSerialize(value) {
  if (value === null || value === undefined) {
    return 'null'
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? 'null' : stableSerialize(item))).join(',')}]`
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .sort()
    const entries = keys.map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`)
    return `{${entries.join(',')}}`
  }
  return JSON.stringify(value)
}

export function areSettingsEqual(a, b) {
  return stableSerialize(normalizeSettings(a)) === stableSerialize(normalizeSettings(b))
}

export function hasUnsavedChanges(savedSettings, draftSettings) {
  return !areSettingsEqual(savedSettings, draftSettings)
}

/**
 * Validates a complete draft settings object before dispatching a save request.
 */
export function validateSettingsDraft(draft) {
  if (!isPlainObject(draft)) {
    return {
      valid: false,
      errors: ['Settings draft must be an object.'],
      payload: null,
    }
  }

  const errors = []

  if (!SUPPORTED_LANGUAGES.includes(draft.language)) {
    errors.push(`Invalid language: '${draft.language}'.`)
  }
  if (!SUPPORTED_THEMES.includes(draft.theme)) {
    errors.push(`Invalid theme: '${draft.theme}'.`)
  }
  if (!SUPPORTED_FONTS.includes(draft.font)) {
    errors.push(`Invalid font: '${draft.font}'.`)
  }
  if (!SUPPORTED_FONT_SIZES.includes(draft.fontSize)) {
    errors.push(`Invalid fontSize: '${draft.fontSize}'.`)
  }
  if (typeof Boolean(draft.onboardingCompleted) !== 'boolean') {
    errors.push("'onboardingCompleted' must be a boolean.")
  }

  if (draft.enabledFeatures !== undefined) {
    if (!isPlainObject(draft.enabledFeatures)) {
      errors.push("'enabledFeatures' must be a plain object.")
    } else {
      for (const [key, flag] of Object.entries(draft.enabledFeatures)) {
        if (typeof flag !== 'boolean') {
          errors.push(`'enabledFeatures.${key}' must be a boolean.`)
        }
      }
      const normalizedFeatures = normalizeEnabledFeatures(draft.enabledFeatures)
      const depCheck = validateFeatureDependencies(normalizedFeatures)
      if (!depCheck.valid) {
        errors.push(...depCheck.errors)
      }
    }
  }

  if (draft.dashboardLayout !== undefined && !Array.isArray(draft.dashboardLayout)) {
    errors.push("'dashboardLayout' must be an array.")
  }

  if (draft.moduleConfigs !== undefined && !isPlainObject(draft.moduleConfigs)) {
    errors.push("'moduleConfigs' must be an object.")
  }

  if (errors.length > 0) {
    return { valid: false, errors, payload: null }
  }

  return {
    valid: true,
    errors: [],
    payload: normalizeSettings(draft),
  }
}

export function shouldBlockSettingsNavigation({ isDirty, currentPathname, nextPathname }) {
  return Boolean(isDirty && currentPathname !== nextPathname)
}

/**
 * Coordinates duplicate-submit protection, full draft validation, and committed persistence.
 */
export async function executeSettingsSave({ draft, commitFn, inFlightRef }) {
  if (inFlightRef?.current) {
    return { ok: false, duplicate: true }
  }

  const validation = validateSettingsDraft(draft)
  if (!validation.valid) {
    return {
      ok: false,
      validationErrors: validation.errors,
      error: validation.errors.join(' '),
    }
  }

  if (inFlightRef) {
    inFlightRef.current = true
  }

  try {
    const result = await commitFn(validation.payload)
    if (result && result.ok === false) {
      return {
        ok: false,
        error: result.error || 'Failed to save settings.',
        isNetworkError: Boolean(result.isNetworkError),
        validationErrors: result.validationErrors,
      }
    }
    const saved =
      result && isPlainObject(result.settings) ? result.settings : result
    return {
      ok: true,
      settings: normalizeSettings(saved ?? validation.payload),
    }
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Failed to save settings.',
      isNetworkError: Boolean(err?.isNetworkError),
    }
  } finally {
    if (inFlightRef) {
      inFlightRef.current = false
    }
  }
}
