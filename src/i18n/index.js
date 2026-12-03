import enCommon from '../locales/en/common.json' with { type: 'json' }
import enNav from '../locales/en/nav.json' with { type: 'json' }
import enSettings from '../locales/en/settings.json' with { type: 'json' }
import enFeatures from '../locales/en/features.json' with { type: 'json' }
import enDashboard from '../locales/en/dashboard.json' with { type: 'json' }

import arCommon from '../locales/ar/common.json' with { type: 'json' }
import arNav from '../locales/ar/nav.json' with { type: 'json' }
import arSettings from '../locales/ar/settings.json' with { type: 'json' }
import arFeatures from '../locales/ar/features.json' with { type: 'json' }
import arDashboard from '../locales/ar/dashboard.json' with { type: 'json' }

export const DEFAULT_LOCALE = 'en'

export const SUPPORTED_LOCALES = Object.freeze({
  en: Object.freeze({
    code: 'en',
    dir: 'ltr',
    nativeName: 'English',
    intlLocale: 'en-US',
  }),
  ar: Object.freeze({
    code: 'ar',
    dir: 'rtl',
    nativeName: 'العربية',
    intlLocale: 'ar-EG',
  }),
})

export const LOCALE_CATALOGS = Object.freeze({
  en: {
    common: enCommon,
    nav: enNav,
    settings: enSettings,
    features: enFeatures,
    dashboard: enDashboard,
  },
  ar: {
    common: arCommon,
    nav: arNav,
    settings: arSettings,
    features: arFeatures,
    dashboard: arDashboard,
  },
})

/**
 * Resolves a stored language preference ('system' | 'en' | 'ar') to a supported concrete locale.
 */
export function resolveLocale(languageSetting = 'system', systemLanguage = null) {
  if (languageSetting === 'en' || languageSetting === 'ar') {
    return languageSetting
  }

  const detected =
    systemLanguage ??
    (typeof navigator !== 'undefined' ? navigator.language || navigator.languages?.[0] : null) ??
    DEFAULT_LOCALE

  const lower = String(detected).toLowerCase()
  if (lower.startsWith('ar')) return 'ar'
  return DEFAULT_LOCALE
}

export function getDirectionForLocale(locale) {
  return SUPPORTED_LOCALES[locale]?.dir ?? 'ltr'
}

export function getIntlLocale(locale) {
  return SUPPORTED_LOCALES[locale]?.intlLocale ?? 'en-US'
}

function getNestedValue(obj, pathSegments) {
  let cursor = obj
  for (const seg of pathSegments) {
    if (cursor && typeof cursor === 'object' && Object.prototype.hasOwnProperty.call(cursor, seg)) {
      cursor = cursor[seg]
    } else {
      return undefined
    }
  }
  return typeof cursor === 'string' ? cursor : undefined
}

function lookupTemplate(catalog, key, locale, params) {
  if (!catalog || typeof key !== 'string') return undefined
  const parts = key.split('.')
  if (parts.length < 2) return undefined

  const [namespace, ...rest] = parts
  const nsObj = catalog[namespace]
  if (!nsObj) return undefined

  if (params && typeof params.count === 'number') {
    const lastIdx = rest.length - 1
    const baseName = rest[lastIdx]
    const prefix = rest.slice(0, lastIdx)
    let category = 'other'
    try {
      category = new Intl.PluralRules(locale).select(params.count)
    } catch {
      category = params.count === 1 ? 'one' : 'other'
    }

    const candidates = [`${baseName}_${category}`]
    if (category !== 'other') candidates.push(`${baseName}_other`)
    for (const candidate of candidates) {
      const val = getNestedValue(nsObj, [...prefix, candidate])
      if (val !== undefined) return val
    }
  }

  return getNestedValue(nsObj, rest)
}

function interpolate(template, params, locale) {
  if (!params || typeof template !== 'string') return template
  return template.replace(/\{\{(\w+)\}\}/g, (_, token) => {
    if (!Object.prototype.hasOwnProperty.call(params, token) || params[token] === undefined) {
      return `{{${token}}}`
    }
    const raw = params[token]
    if (typeof raw === 'number') {
      return formatNumber(raw, locale)
    }
    return String(raw)
  })
}

export function formatNumber(value, locale = DEFAULT_LOCALE, options) {
  const num = Number(value)
  if (!Number.isFinite(num)) return String(value ?? '')
  try {
    return new Intl.NumberFormat(getIntlLocale(locale), options).format(num)
  } catch {
    return String(num)
  }
}

export function formatDate(value, locale = DEFAULT_LOCALE, options = { dateStyle: 'medium' }) {
  if (value === null || value === undefined || value === '') return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  try {
    return new Intl.DateTimeFormat(getIntlLocale(locale), options).format(date)
  } catch {
    return date.toLocaleDateString()
  }
}

/**
 * Builds a deterministic, null-safe translator function for a given locale.
 * Fallback chain: active locale -> English default locale -> translation key.
 */
export function createTranslator(locale = DEFAULT_LOCALE, catalogs = LOCALE_CATALOGS) {
  const activeLocale = SUPPORTED_LOCALES[locale] ? locale : DEFAULT_LOCALE
  const activeCatalog = catalogs[activeLocale] ?? catalogs[DEFAULT_LOCALE]
  const fallbackCatalog = catalogs[DEFAULT_LOCALE]

  return function t(key, params) {
    if (!key || typeof key !== 'string') return ''
    const primary = lookupTemplate(activeCatalog, key, activeLocale, params)
    if (primary !== undefined) {
      return interpolate(primary, params, activeLocale)
    }
    if (activeLocale !== DEFAULT_LOCALE) {
      const fallback = lookupTemplate(fallbackCatalog, key, DEFAULT_LOCALE, params)
      if (fallback !== undefined) {
        return interpolate(fallback, params, activeLocale)
      }
    }
    return key
  }
}
