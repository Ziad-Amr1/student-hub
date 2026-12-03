import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import PageHeader from '../components/layout/PageHeader'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import ErrorBanner from '../components/ui/ErrorBanner'
import { DEFAULT_ENABLED_FEATURES, toggleFeatureWithDependencies } from '../config/featureRegistry'
import { useSettings } from '../context/SettingsContext'
import { cx } from '../utils/cx'
import {
  executeSettingsSave,
  hasUnsavedChanges,
  normalizeSettings,
  shouldBlockSettingsNavigation,
} from '../utils/settingsDraft'
import AppearanceSection from './settings/AppearanceSection'
import LanguageSection from './settings/LanguageSection'
import FeaturesSection from './settings/FeaturesSection'
import DataBackupSection from './settings/DataBackupSection'
import UnsavedChangesBar from './settings/UnsavedChangesBar'

export default function Settings() {
  const { settings, error: loadError, refreshSettings, commitSettings, t } = useSettings()

  const [savedSettings, setSavedSettings] = useState(() => normalizeSettings(settings))
  const [draftSettings, setDraftSettings] = useState(() => normalizeSettings(settings))
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const savingRef = useRef(false)

  const isDirty = useMemo(
    () => hasUnsavedChanges(savedSettings, draftSettings),
    [savedSettings, draftSettings]
  )
  const isDirtyRef = useRef(isDirty)
  isDirtyRef.current = isDirty

  // Load persisted settings from backend on Settings entry; keep draft clean if unedited.
  useEffect(() => {
    let active = true
    refreshSettings().then((result) => {
      if (!active || !result?.ok || !result.settings) return
      const canonical = normalizeSettings(result.settings)
      setSavedSettings(canonical)
      if (!isDirtyRef.current) {
        setDraftSettings(canonical)
      }
    })
    return () => {
      active = false
    }
  }, [refreshSettings])

  // Browser refresh / tab-close protection only when there are actual unsaved changes.
  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return undefined
    const handleBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      shouldBlockSettingsNavigation({
        isDirty,
        currentPathname: currentLocation.pathname,
        nextPathname: nextLocation.pathname,
      })
  )

  const handlePatchDraft = useCallback((patch) => {
    setSaveError('')
    setDraftSettings((prev) =>
      normalizeSettings({
        ...prev,
        ...patch,
      })
    )
  }, [])

  const handleToggleFeature = useCallback((featureId, nextEnabled) => {
    setSaveError('')
    setDraftSettings((prev) => {
      const { nextMap } = toggleFeatureWithDependencies(
        prev.enabledFeatures,
        featureId,
        nextEnabled
      )
      return normalizeSettings({
        ...prev,
        enabledFeatures: nextMap,
      })
    })
  }, [])

  const handleResetFeatures = useCallback(() => {
    setSaveError('')
    setDraftSettings((prev) =>
      normalizeSettings({
        ...prev,
        enabledFeatures: { ...DEFAULT_ENABLED_FEATURES },
      })
    )
  }, [])

  const handleCancel = useCallback(() => {
    setSaveError('')
    setDraftSettings(normalizeSettings(savedSettings))
  }, [savedSettings])

  const handleSave = useCallback(async () => {
    if (savingRef.current) return
    setSaveError('')
    setIsSaving(true)

    const result = await executeSettingsSave({
      draft: draftSettings,
      commitFn: commitSettings,
      inFlightRef: savingRef,
    })

    setIsSaving(false)

    if (result?.duplicate) return

    if (result?.ok) {
      const committed = normalizeSettings(result.settings)
      setSavedSettings(committed)
      setDraftSettings(committed)
      setSaveError('')
      return
    }

    if (result?.validationErrors?.length) {
      setSaveError(t('settings.unsaved.validationError', { message: result.error }))
    } else {
      setSaveError(t('settings.saveError', { message: result?.error || 'Unknown error' }))
    }
  }, [commitSettings, draftSettings, t])

  const displayError = saveError || (loadError ? t('settings.saveError', { message: loadError }) : '')

  return (
    <article className={cx('space-y-6 min-w-0', isDirty && 'pb-28 lg:pb-24')}>
      <PageHeader title={t('settings.title')} description={t('settings.description')} />

      {displayError && <ErrorBanner message={displayError} />}

      <div className="space-y-6">
        <AppearanceSection draft={draftSettings} onPatchDraft={handlePatchDraft} />
        <LanguageSection draft={draftSettings} onPatchDraft={handlePatchDraft} />
        <FeaturesSection
          draft={draftSettings}
          onToggleFeature={handleToggleFeature}
          onResetFeatures={handleResetFeatures}
        />
        <DataBackupSection />
      </div>

      <UnsavedChangesBar
        visible={isDirty}
        saving={isSaving}
        onCancel={handleCancel}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        onConfirm={() => {
          setSaveError('')
          setDraftSettings(normalizeSettings(savedSettings))
          blocker.proceed?.()
        }}
        title={t('settings.unsaved.dialogTitle')}
        message={t('settings.unsaved.dialogMessage')}
        cancelLabel={t('settings.unsaved.keepEditing')}
        confirmLabel={t('settings.unsaved.discardChanges')}
      />
    </article>
  )
}
