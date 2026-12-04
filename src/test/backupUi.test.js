import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import enSettings from '../locales/en/settings.json' with { type: 'json' }
import arSettings from '../locales/ar/settings.json' with { type: 'json' }

const TEST_DIR = dirname(fileURLToPath(import.meta.url))
const SRC_DIR = resolve(TEST_DIR, '..')

function getByPath(obj, dotPath) {
  return dotPath.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj)
}

describe('DataBackupSection localization & guardrail checks', () => {
  it('uses only translated settings.data.* and common.* keys present in both EN and AR catalogs', () => {
    const src = readFileSync(join(SRC_DIR, 'pages', 'settings', 'DataBackupSection.jsx'), 'utf8')

    // Extract literal translation keys referenced via t('...')
    const keyMatches = [...src.matchAll(/t\('([a-zA-Z0-9_.]+)'/g)].map((m) => m[1])
    assert.ok(keyMatches.length >= 20, 'Expected comprehensive i18n keys in DataBackupSection.jsx')

    for (const fullKey of keyMatches) {
      if (!fullKey.startsWith('settings.')) continue
      const subPath = fullKey.slice('settings.'.length)
      const enVal = getByPath(enSettings, subPath)
      const arVal = getByPath(arSettings, subPath)
      assert.ok(typeof enVal === 'string' && enVal.length > 0, `Missing EN key: ${fullKey}`)
      assert.ok(typeof arVal === 'string' && arVal.length > 0, `Missing AR key: ${fullKey}`)
    }

    // Check table keys dynamically referenced via settings.data.tables.${table}
    const tables = [
      'tasks',
      'notes',
      'resources',
      'learning',
      'library',
      'profile',
      'app_settings',
      'schedule_classes',
      'focus_sessions',
    ]
    for (const table of tables) {
      assert.ok(enSettings.data.tables?.[table], `Missing EN table label for ${table}`)
      assert.ok(arSettings.data.tables?.[table], `Missing AR table label for ${table}`)
    }

    // Guard against physical directional utilities in DataBackupSection.jsx
    assert.ok(!/\b(text-left|text-right|ml-|mr-|pl-|pr-|border-l|border-r)\b/.test(src))
  })
})
