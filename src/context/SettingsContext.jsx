import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { DirectionProvider } from '@radix-ui/react-direction'
import { settingsApi } from '../api/settingsApi.js'
import {
  DEFAULT_ENABLED_FEATURES,
  toggleFeatureWithDependencies,
} from '../config/featureRegistry.js'
import { createTranslator, formatDate, formatNumber } from '../i18n/index.js'
import {
  applyRootPreferences,
  CLIENT_DEFAULT_SETTINGS,
  readBootstrapMirror,
  readPrefersDark,
  writeBootstrapMirror,
} from '../utils/theme.js'
import { normalizeSettings, validateSettingsDraft } from '../utils/settingsDraft.js'

const SettingsContext = createContext(null)

function buildInitialSettings() {
  const mirror = readBootstrapMirror()
  return normalizeSettings({
    ...CLIENT_DEFAULT_SETTINGS,
    ...(mirror || {}),
  })
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(buildInitialSettings)
  const [prefersDark, setPrefersDark] = useState(readPrefersDark)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const savingRef = useRef(false)
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  // Listen to OS color-scheme changes so `theme === 'system'` updates live.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined
    }
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event) => setPrefersDark(event.matches)
    setPrefersDark(mql.matches)

    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    }
    mql.addListener(onChange)
    return () => mql.removeListener(onChange)
  }, [])

  const refreshSettings = useCallback(async () => {
    try {
      const remote = await settingsApi.get()
      if (!remote) {
        return { ok: true, settings: settingsRef.current }
      }
      const normalized = normalizeSettings({
        ...CLIENT_DEFAULT_SETTINGS,
        ...remote,
      })
      setSettings(normalized)
      writeBootstrapMirror(normalized)
      setOffline(false)
      setError('')
      return { ok: true, settings: normalized }
    } catch (err) {
      const message = err?.message || 'Failed to load settings.'
      if (err?.isNetworkError) {
        setOffline(true)
      } else {
        setError(message)
      }
      return { ok: false, error: message, isNetworkError: Boolean(err?.isNetworkError) }
    }
  }, [])

  // Fetch authoritative persisted settings from SQLite on mount.
  useEffect(() => {
    let active = true
    refreshSettings().finally(() => {
      if (active) setLoading(false)
    })
    return () => {
      active = false
    }
  }, [refreshSettings])

  // Compute and apply authoritative root attributes (`data-theme`, `lang`, `dir`, `data-font`, `data-font-size`).
  const resolved = useMemo(
    () =>
      applyRootPreferences({
        themeSetting: settings.theme,
        languageSetting: settings.language,
        font: settings.font,
        fontSize: settings.fontSize,
        prefersDark,
      }),
    [settings.theme, settings.language, settings.font, settings.fontSize, prefersDark]
  )

  const t = useMemo(() => createTranslator(resolved.resolvedLocale), [resolved.resolvedLocale])

  const formatLocaleNumber = useCallback(
    (value, options) => formatNumber(value, resolved.resolvedLocale, options),
    [resolved.resolvedLocale]
  )

  const formatLocaleDate = useCallback(
    (value, options) => formatDate(value, resolved.resolvedLocale, options),
    [resolved.resolvedLocale]
  )

  const commitSettings = useCallback(async (nextFullSettings) => {
    if (savingRef.current) {
      return { ok: false, duplicate: true, error: 'A save is already in progress.' }
    }

    const validation = validateSettingsDraft(nextFullSettings)
    if (!validation.valid) {
      const message = validation.errors.join(' ')
      return {
        ok: false,
        error: message,
        validationErrors: validation.errors,
      }
    }

    savingRef.current = true
    setSaving(true)
    setError('')

    try {
      const saved = await settingsApi.update(validation.payload)
      const normalized = normalizeSettings({
        ...CLIENT_DEFAULT_SETTINGS,
        ...(saved || validation.payload),
      })
      setSettings(normalized)
      writeBootstrapMirror(normalized)
      setOffline(false)
      setError('')
      return { ok: true, settings: normalized }
    } catch (err) {
      const message = err?.message || 'Failed to save settings.'
      if (err?.isNetworkError) {
        setOffline(true)
      }
      return {
        ok: false,
        error: message,
        isNetworkError: Boolean(err?.isNetworkError),
      }
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }, [])

  const updateSettings = useCallback(
    async (patch) => {
      const current = settingsRef.current
      const nextEnabled =
        patch?.enabledFeatures !== undefined
          ? { ...current.enabledFeatures, ...patch.enabledFeatures }
          : current.enabledFeatures
      const nextCandidate = normalizeSettings({
        ...current,
        ...patch,
        enabledFeatures: nextEnabled,
      })
      return commitSettings(nextCandidate)
    },
    [commitSettings]
  )

  const toggleFeature = useCallback(
    async (featureId, nextEnabled) => {
      const { nextMap, autoChanged } = toggleFeatureWithDependencies(
        settingsRef.current.enabledFeatures,
        featureId,
        nextEnabled
      )
      const result = await updateSettings({ enabledFeatures: nextMap })
      return { ...result, nextMap, autoChanged }
    },
    [updateSettings]
  )

  const resetFeatureDefaults = useCallback(async () => {
    return updateSettings({ enabledFeatures: { ...DEFAULT_ENABLED_FEATURES } })
  }, [updateSettings])

  const value = useMemo(
    () => ({
      settings,
      resolvedTheme: resolved.resolvedTheme,
      resolvedLocale: resolved.resolvedLocale,
      resolvedDir: resolved.resolvedDir,
      loading,
      saving,
      error,
      offline,
      t,
      formatNumber: formatLocaleNumber,
      formatDate: formatLocaleDate,
      refreshSettings,
      commitSettings,
      updateSettings,
      toggleFeature,
      resetFeatureDefaults,
    }),
    [
      settings,
      resolved,
      loading,
      saving,
      error,
      offline,
      t,
      formatLocaleNumber,
      formatLocaleDate,
      refreshSettings,
      commitSettings,
      updateSettings,
      toggleFeature,
      resetFeatureDefaults,
    ]
  )

  return (
    <SettingsContext.Provider value={value}>
      <DirectionProvider dir={resolved.resolvedDir}>{children}</DirectionProvider>
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider.')
  }
  return ctx
}
