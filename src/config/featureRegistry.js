import {
  FEATURE_DEFINITIONS,
  FEATURE_MAP,
  FEATURE_IDS,
  DEFAULT_ENABLED_FEATURES,
  normalizeEnabledFeatures,
  validateFeatureDependencies,
  toggleFeatureWithDependencies,
} from '../../shared/features.js'

const FEATURE_UI_META = Object.freeze({
  finance: {
    iconName: 'Wallet',
    titleKey: 'features.finance.title',
    descriptionKey: 'features.finance.description',
  },
  dictionary: {
    iconName: 'BookA',
    titleKey: 'features.dictionary.title',
    descriptionKey: 'features.dictionary.description',
  },
  flashcards: {
    iconName: 'Layers',
    titleKey: 'features.flashcards.title',
    descriptionKey: 'features.flashcards.description',
  },
  podcasts: {
    iconName: 'Headphones',
    titleKey: 'features.podcasts.title',
    descriptionKey: 'features.podcasts.description',
  },
  voiceNotes: {
    iconName: 'Mic',
    titleKey: 'features.voiceNotes.title',
    descriptionKey: 'features.voiceNotes.description',
  },
  weather: {
    iconName: 'CloudSun',
    titleKey: 'features.weather.title',
    descriptionKey: 'features.weather.description',
  },
})

export const FEATURE_REGISTRY = Object.freeze(
  FEATURE_DEFINITIONS.map((def) => ({
    ...def,
    ...(FEATURE_UI_META[def.id] || {
      iconName: 'Sparkles',
      titleKey: `features.${def.id}.title`,
      descriptionKey: `features.${def.id}.description`,
    }),
  }))
)

export {
  FEATURE_MAP,
  FEATURE_IDS,
  DEFAULT_ENABLED_FEATURES,
  normalizeEnabledFeatures,
  validateFeatureDependencies,
  toggleFeatureWithDependencies,
}

export function isFeatureEnabled(enabledFeatures, featureId) {
  const normalized = normalizeEnabledFeatures(enabledFeatures)
  return Boolean(normalized[featureId])
}

/**
 * Filters navigation items against the centralized Feature Registry.
 * Core navigation entries without a `featureId` are always shown; optional
 * module entries are included only when their feature is enabled and unlocked.
 */
export function getActiveNavItems(navItems, enabledFeatures) {
  const safeFeatures = normalizeEnabledFeatures(enabledFeatures)
  return navItems.filter((item) => {
    if (!item.featureId) return true
    return Boolean(safeFeatures[item.featureId])
  })
}
