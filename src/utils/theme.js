import { resolveLocale, getDirectionForLocale } from '../i18n/index.js'

export const SETTINGS_BOOTSTRAP_KEY = 'student-hub:settings-bootstrap'

export const CLIENT_DEFAULT_SETTINGS = Object.freeze({
  language: 'system',
  theme: 'system',
  font: 'default',
  fontSize: 'md',
  onboardingCompleted: false,
  enabledFeatures: {},
  dashboardLayout: [],
  moduleConfigs: {},
})

export function resolveTheme(themeSetting = 'system', prefersDark = false) {
  if (themeSetting === 'dark') return 'dark'
  if (themeSetting === 'light') return 'light'
  return prefersDark ? 'dark' : 'light'
}

export function readPrefersDark() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * Synchronously applies language, direction, theme, font family, and font size
 * onto the authoritative root HTML element (`document.documentElement`).
 */
export function applyRootPreferences({
  themeSetting = 'system',
  languageSetting = 'system',
  font = 'default',
  fontSize = 'md',
  prefersDark = readPrefersDark(),
  systemLanguage = null,
  root = typeof document !== 'undefined' ? document.documentElement : null,
} = {}) {
  const resolvedTheme = resolveTheme(themeSetting, prefersDark)
  const resolvedLocale = resolveLocale(languageSetting, systemLanguage)
  const resolvedDir = getDirectionForLocale(resolvedLocale)
  const safeFont = font || 'default'
  const safeFontSize = fontSize || 'md'

  if (root) {
    root.dataset.theme = resolvedTheme
    root.lang = resolvedLocale
    root.dir = resolvedDir
    root.dataset.font = safeFont
    root.dataset.fontSize = safeFontSize
  }

  return {
    resolvedTheme,
    resolvedLocale,
    resolvedDir,
    font: safeFont,
    fontSize: safeFontSize,
  }
}

export function readBootstrapMirror() {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(SETTINGS_BOOTSTRAP_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function writeBootstrapMirror(settings) {
  if (typeof localStorage === 'undefined' || !settings) return
  try {
    localStorage.setItem(
      SETTINGS_BOOTSTRAP_KEY,
      JSON.stringify({
        language: settings.language ?? 'system',
        theme: settings.theme ?? 'system',
        font: settings.font ?? 'default',
        fontSize: settings.fontSize ?? 'md',
        enabledFeatures: settings.enabledFeatures ?? {},
      })
    )
  } catch {
    // ignore storage quota errors
  }
}
