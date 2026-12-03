/**
 * Authoritative Feature Registry (Single Source of Truth)
 * Shared by both backend validation (`backend/src/models/Settings.js`)
 * and frontend registry/navigation/widgets (`src/config/featureRegistry.js`).
 *
 * Keep this file pure ESM with zero Node-only or browser-only imports.
 */

export const FEATURE_DEFINITIONS = Object.freeze([
  {
    id: 'finance',
    group: 'productivity',
    defaultEnabled: false,
    dependencies: [],
    optionalIntegrations: [],
    status: 'planned',
    routePath: '/finance',
    navPlacement: 'sidebar',
    widgets: ['financeSummary'],
    quickAddActions: ['addExpense'],
    searchProviders: ['finance'],
  },
  {
    id: 'dictionary',
    group: 'study',
    defaultEnabled: false,
    dependencies: [],
    optionalIntegrations: ['flashcards'],
    status: 'planned',
    routePath: '/dictionary',
    navPlacement: 'sidebar',
    widgets: ['vocabularyRecent'],
    quickAddActions: ['addWord'],
    searchProviders: ['dictionary'],
  },
  {
    id: 'flashcards',
    group: 'study',
    defaultEnabled: false,
    // Flashcards is intentionally standalone and works without Dictionary;
    // when Dictionary is also enabled, it optionally integrates vocabulary cards.
    dependencies: [],
    optionalIntegrations: ['dictionary'],
    status: 'planned',
    routePath: '/flashcards',
    navPlacement: 'sidebar',
    widgets: ['flashcardsDue'],
    quickAddActions: ['addFlashcard'],
    searchProviders: ['flashcards'],
  },
  {
    id: 'podcasts',
    group: 'study',
    defaultEnabled: false,
    dependencies: [],
    optionalIntegrations: [],
    status: 'planned',
    routePath: '/library?tab=podcasts',
    navPlacement: 'sidebar',
    widgets: ['podcastProgress'],
    quickAddActions: ['addPodcast'],
    searchProviders: ['podcasts'],
  },
  {
    id: 'voiceNotes',
    group: 'productivity',
    defaultEnabled: false,
    dependencies: [],
    optionalIntegrations: [],
    status: 'planned',
    routePath: null, // Embedded inside Notes rather than a separate tab
    navPlacement: 'embedded',
    widgets: [],
    quickAddActions: ['recordVoice'],
    searchProviders: ['voiceNotes'],
  },
  {
    id: 'weather',
    group: 'lifestyle',
    defaultEnabled: false,
    dependencies: [],
    optionalIntegrations: [],
    status: 'planned',
    routePath: null,
    navPlacement: 'widget',
    widgets: ['weather5Day'],
    quickAddActions: [],
    searchProviders: [],
  },
])

export const FEATURE_MAP = Object.freeze(
  Object.fromEntries(FEATURE_DEFINITIONS.map((def) => [def.id, def]))
)

export const FEATURE_IDS = Object.freeze(FEATURE_DEFINITIONS.map((def) => def.id))

export const DEFAULT_ENABLED_FEATURES = Object.freeze(
  Object.fromEntries(FEATURE_DEFINITIONS.map((def) => [def.id, def.defaultEnabled]))
)

/**
 * Produces a complete, sanitized enabledFeatures map over known registry IDs.
 * Unknown feature keys are dropped; missing keys default to registry defaults.
 */
export function normalizeEnabledFeatures(input) {
  const normalized = { ...DEFAULT_ENABLED_FEATURES }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return normalized
  }
  for (const id of FEATURE_IDS) {
    if (typeof input[id] === 'boolean') {
      normalized[id] = input[id]
    }
  }
  return normalized
}

/**
 * Validates that every enabled feature has all required dependencies enabled.
 */
export function validateFeatureDependencies(enabledMap, definitions = FEATURE_DEFINITIONS) {
  const safeMap = normalizeEnabledFeatures(enabledMap)
  const errors = []
  const missingByFeature = {}

  for (const def of definitions) {
    if (!safeMap[def.id]) continue
    const missing = (def.dependencies || []).filter((depId) => !safeMap[depId])
    if (missing.length > 0) {
      missingByFeature[def.id] = missing
      errors.push(
        `Feature '${def.id}' requires disabled dependency feature(s): ${missing.join(', ')}.`
      )
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    missingByFeature,
  }
}

/**
 * Toggles a single feature and cascades required dependency changes cleanly
 * without ever touching or deleting underlying module data.
 */
export function toggleFeatureWithDependencies(
  enabledMap,
  featureId,
  nextEnabled,
  definitions = FEATURE_DEFINITIONS
) {
  if (!Object.prototype.hasOwnProperty.call(FEATURE_MAP, featureId)) {
    throw new Error(`Unknown feature id '${featureId}'.`)
  }

  const defById = Object.fromEntries(definitions.map((d) => [d.id, d]))
  const nextMap = normalizeEnabledFeatures(enabledMap)
  const autoChanged = []

  if (nextEnabled) {
    const visitEnable = (id, isRoot) => {
      if (!nextMap[id]) {
        nextMap[id] = true
        if (!isRoot) autoChanged.push({ id, enabled: true })
      }
      const deps = defById[id]?.dependencies || []
      for (const depId of deps) {
        visitEnable(depId, false)
      }
    }
    visitEnable(featureId, true)
  } else {
    const visitDisable = (id, isRoot) => {
      if (nextMap[id]) {
        nextMap[id] = false
        if (!isRoot) autoChanged.push({ id, enabled: false })
      }
      for (const candidate of definitions) {
        if (nextMap[candidate.id] && (candidate.dependencies || []).includes(id)) {
          visitDisable(candidate.id, false)
        }
      }
    }
    visitDisable(featureId, true)
  }

  return { nextMap, autoChanged }
}
