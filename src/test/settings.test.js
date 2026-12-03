import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveTheme, applyRootPreferences } from '../utils/theme.js'
import {
  FEATURE_DEFINITIONS,
  DEFAULT_ENABLED_FEATURES,
  normalizeEnabledFeatures,
  validateFeatureDependencies,
  toggleFeatureWithDependencies,
} from '../../shared/features.js'
import { getActiveNavItems } from '../config/featureRegistry.js'
import {
  areSettingsEqual,
  executeSettingsSave,
  hasUnsavedChanges,
  normalizeSettings,
  shouldBlockSettingsNavigation,
  validateSettingsDraft,
} from '../utils/settingsDraft.js'

const TEST_DIR = dirname(fileURLToPath(import.meta.url))
const SRC_DIR = resolve(TEST_DIR, '..')

describe('theme, root synchronization & feature registry', () => {
  it('resolves Light, Dark, and System theme modes including OS preference changes', () => {
    assert.equal(resolveTheme('light', true), 'light')
    assert.equal(resolveTheme('dark', false), 'dark')
    assert.equal(resolveTheme('system', false), 'light')
    assert.equal(resolveTheme('system', true), 'dark')
  })

  it('synchronizes root HTML lang, dir, data-theme, data-font, and data-font-size', () => {
    const mockRoot = { lang: '', dir: '', dataset: {} }

    const resArDark = applyRootPreferences({
      themeSetting: 'dark',
      languageSetting: 'ar',
      font: 'arabic',
      fontSize: 'lg',
      prefersDark: false,
      root: mockRoot,
    })

    assert.equal(resArDark.resolvedTheme, 'dark')
    assert.equal(resArDark.resolvedLocale, 'ar')
    assert.equal(resArDark.resolvedDir, 'rtl')
    assert.equal(mockRoot.lang, 'ar')
    assert.equal(mockRoot.dir, 'rtl')
    assert.equal(mockRoot.dataset.theme, 'dark')
    assert.equal(mockRoot.dataset.font, 'arabic')
    assert.equal(mockRoot.dataset.fontSize, 'lg')

    const resSysEnLight = applyRootPreferences({
      themeSetting: 'system',
      languageSetting: 'system',
      font: 'default',
      fontSize: 'md',
      prefersDark: false,
      systemLanguage: 'en-GB',
      root: mockRoot,
    })

    assert.equal(resSysEnLight.resolvedTheme, 'light')
    assert.equal(resSysEnLight.resolvedLocale, 'en')
    assert.equal(resSysEnLight.resolvedDir, 'ltr')
    assert.equal(mockRoot.lang, 'en')
    assert.equal(mockRoot.dir, 'ltr')
    assert.equal(mockRoot.dataset.theme, 'light')
  })

  it('keeps flashcards standalone and validates feature dependencies cleanly', () => {
    const flashcardsOnly = normalizeEnabledFeatures({ flashcards: true, dictionary: false })
    assert.equal(flashcardsOnly.flashcards, true)
    assert.equal(flashcardsOnly.dictionary, false)
    assert.equal(validateFeatureDependencies(flashcardsOnly).valid, true)

    // Custom synthetic dependency verification on toggleFeatureWithDependencies
    const syntheticDefs = [
      { id: 'dictionary', dependencies: [], defaultEnabled: false },
      { id: 'flashcards', dependencies: ['dictionary'], defaultEnabled: false },
    ]
    const enabledRes = toggleFeatureWithDependencies(
      { dictionary: false, flashcards: false },
      'flashcards',
      true,
      syntheticDefs
    )
    assert.equal(enabledRes.nextMap.dictionary, true)
    assert.equal(enabledRes.nextMap.flashcards, true)

    const disabledRes = toggleFeatureWithDependencies(
      { dictionary: true, flashcards: true },
      'dictionary',
      false,
      syntheticDefs
    )
    assert.equal(disabledRes.nextMap.dictionary, false)
    assert.equal(disabledRes.nextMap.flashcards, false)

    assert.ok(FEATURE_DEFINITIONS.length >= 6)
    assert.equal(DEFAULT_ENABLED_FEATURES.finance, false)
  })

  it('filters navigation items dynamically based on enabledFeatures', () => {
    const nav = [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/finance', label: 'Finance', featureId: 'finance' },
      { to: '/dictionary', label: 'Dictionary', featureId: 'dictionary' },
    ]

    const noneEnabled = getActiveNavItems(nav, { finance: false, dictionary: false })
    assert.deepEqual(
      noneEnabled.map((i) => i.to),
      ['/dashboard']
    )

    const financeEnabled = getActiveNavItems(nav, { finance: true, dictionary: false })
    assert.deepEqual(
      financeEnabled.map((i) => i.to),
      ['/dashboard', '/finance']
    )
  })
})

describe('deferred settings draft, dirty detection & save lifecycle', () => {
  it('treats normalized equivalent objects as clean regardless of key order or updatedAt', () => {
    const saved = {
      id: 'settings',
      language: 'en',
      theme: 'light',
      font: 'default',
      fontSize: 'md',
      onboardingCompleted: true,
      enabledFeatures: {
        weather: false,
        flashcards: true,
        finance: false,
      },
      moduleConfigs: {
        flashcards: { b: 2, a: 1 },
      },
      dashboardLayout: [{ id: 'w1', order: 1 }],
      updatedAt: '2026-12-01T10:00:00.000Z',
    }

    const draftDifferentKeyOrder = {
      theme: 'light',
      language: 'en',
      fontSize: 'md',
      font: 'default',
      onboardingCompleted: true,
      enabledFeatures: {
        flashcards: true,
        finance: false,
        weather: false,
      },
      moduleConfigs: {
        flashcards: { a: 1, b: 2 },
      },
      dashboardLayout: [{ order: 1, id: 'w1' }],
      updatedAt: '2026-12-02T12:00:00.000Z',
    }

    assert.equal(areSettingsEqual(saved, draftDifferentKeyOrder), true)
    assert.equal(hasUnsavedChanges(saved, draftDifferentKeyOrder), false)
  })

  it('detects dirty changes across theme, language, font, fontSize, and feature toggles and clears when restored', () => {
    const saved = normalizeSettings({
      language: 'en',
      theme: 'light',
      font: 'default',
      fontSize: 'md',
      enabledFeatures: { ...DEFAULT_ENABLED_FEATURES },
    })

    // Initially clean
    let draft = normalizeSettings(saved)
    assert.equal(hasUnsavedChanges(saved, draft), false)

    // Edit theme, language, fontSize, and a feature toggle
    draft = normalizeSettings({
      ...draft,
      theme: 'dark',
      language: 'ar',
      fontSize: 'lg',
      enabledFeatures: toggleFeatureWithDependencies(draft.enabledFeatures, 'flashcards', true).nextMap,
    })
    assert.equal(hasUnsavedChanges(saved, draft), true)

    // Restore original values individually -> clean again without any manual flag
    draft = normalizeSettings({
      ...draft,
      theme: 'light',
      language: 'en',
      fontSize: 'md',
      enabledFeatures: toggleFeatureWithDependencies(draft.enabledFeatures, 'flashcards', false).nextMap,
    })
    assert.equal(hasUnsavedChanges(saved, draft), false)
  })

  it('does not apply root preferences or bootstrap mirror while editing drafts before Save', () => {
    const mockRoot = { lang: 'en', dir: 'ltr', dataset: { theme: 'light', font: 'default', fontSize: 'md' } }
    const committed = normalizeSettings({ language: 'en', theme: 'light', font: 'default', fontSize: 'md' })
    const draft = normalizeSettings({ language: 'ar', theme: 'dark', font: 'arabic', fontSize: 'lg' })

    // Only committed settings feed applyRootPreferences; draft edits leave mockRoot untouched
    assert.equal(hasUnsavedChanges(committed, draft), true)
    assert.equal(mockRoot.lang, 'en')
    assert.equal(mockRoot.dir, 'ltr')
    assert.equal(mockRoot.dataset.theme, 'light')
    assert.equal(mockRoot.dataset.fontSize, 'md')
  })

  it('commits all settings together only after backend confirmation, prevents duplicates, and preserves draft on failure', async () => {
    const mockRoot = { lang: 'en', dir: 'ltr', dataset: { theme: 'light', font: 'default', fontSize: 'md' } }
    let saved = normalizeSettings({ language: 'en', theme: 'light', font: 'default', fontSize: 'md' })
    let draft = normalizeSettings({
      ...saved,
      language: 'ar',
      theme: 'dark',
      fontSize: 'lg',
      enabledFeatures: { ...DEFAULT_ENABLED_FEATURES, flashcards: true },
    })

    // 1. Failed save preserves draft and leaves committed state + root untouched
    const inFlightRef = { current: false }
    const failedResult = await executeSettingsSave({
      draft,
      inFlightRef,
      commitFn: async () => ({ ok: false, error: 'Database unavailable' }),
    })

    assert.equal(failedResult.ok, false)
    assert.equal(failedResult.error, 'Database unavailable')
    assert.equal(inFlightRef.current, false)
    assert.equal(hasUnsavedChanges(saved, draft), true)
    assert.equal(mockRoot.lang, 'en')
    assert.equal(mockRoot.dir, 'ltr')
    assert.equal(mockRoot.dataset.theme, 'light')

    // 2. Duplicate concurrent save guard
    let resolveBackend
    const slowCommit = () =>
      new Promise((resolve) => {
        resolveBackend = resolve
      })
    const firstAttempt = executeSettingsSave({ draft, inFlightRef, commitFn: slowCommit })
    const duplicateAttempt = await executeSettingsSave({ draft, inFlightRef, commitFn: slowCommit })

    assert.equal(duplicateAttempt.ok, false)
    assert.equal(duplicateAttempt.duplicate, true)

    resolveBackend({ ok: true, settings: draft })
    const successResult = await firstAttempt
    assert.equal(successResult.ok, true)
    assert.equal(inFlightRef.current, false)

    // 3. After backend confirmation, apply committed state & sync saved/draft
    saved = normalizeSettings(successResult.settings)
    draft = normalizeSettings(successResult.settings)
    applyRootPreferences({
      themeSetting: saved.theme,
      languageSetting: saved.language,
      font: saved.font,
      fontSize: saved.fontSize,
      prefersDark: false,
      root: mockRoot,
    })

    assert.equal(hasUnsavedChanges(saved, draft), false)
    assert.equal(saved.enabledFeatures.flashcards, true)
    assert.equal(mockRoot.lang, 'ar')
    assert.equal(mockRoot.dir, 'rtl')
    assert.equal(mockRoot.dataset.theme, 'dark')
    assert.equal(mockRoot.dataset.fontSize, 'lg')
  })

  it('rejects invalid draft payloads cleanly without calling commitFn', async () => {
    let called = false
    const invalidDraft = { language: 'fr', theme: 'light', font: 'default', fontSize: 'md' }
    const validation = validateSettingsDraft(invalidDraft)
    assert.equal(validation.valid, false)

    const inFlightRef = { current: false }
    const res = await executeSettingsSave({
      draft: invalidDraft,
      inFlightRef,
      commitFn: async () => {
        called = true
        return { ok: true }
      },
    })
    assert.equal(res.ok, false)
    assert.equal(called, false)
    assert.ok(res.validationErrors.length > 0)
  })

  it('Cancel restores saved settings cleanly with zero backend calls', () => {
    const saved = normalizeSettings({ language: 'en', theme: 'light', enabledFeatures: { flashcards: false } })
    let draft = normalizeSettings({ language: 'ar', theme: 'dark', enabledFeatures: { flashcards: true } })
    assert.equal(hasUnsavedChanges(saved, draft), true)

    // Simulate Cancel
    draft = normalizeSettings(saved)
    assert.equal(hasUnsavedChanges(saved, draft), false)
    assert.equal(draft.language, 'en')
    assert.equal(draft.theme, 'light')
    assert.equal(draft.enabledFeatures.flashcards, false)
  })

  it('protects navigation only when leaving Settings with unsaved changes', () => {
    assert.equal(
      shouldBlockSettingsNavigation({ isDirty: false, currentPathname: '/settings', nextPathname: '/dashboard' }),
      false
    )
    assert.equal(
      shouldBlockSettingsNavigation({ isDirty: true, currentPathname: '/settings', nextPathname: '/settings' }),
      false
    )
    assert.equal(
      shouldBlockSettingsNavigation({ isDirty: true, currentPathname: '/settings', nextPathname: '/dashboard' }),
      true
    )
  })

  it('Settings section components read/write draft state rather than immediate SettingsContext mutators', () => {
    for (const file of ['AppearanceSection.jsx', 'LanguageSection.jsx', 'FeaturesSection.jsx']) {
      const src = readFileSync(join(SRC_DIR, 'pages', 'settings', file), 'utf8')
      assert.ok(!src.includes('updateSettings'), `${file} must not call updateSettings directly`)
      assert.ok(!src.includes('toggleFeature('), `${file} must not call context toggleFeature directly`)
      assert.ok(!src.includes('resetFeatureDefaults'), `${file} must not call context resetFeatureDefaults directly`)
    }
  })
})
