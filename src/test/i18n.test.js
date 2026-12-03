import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  SUPPORTED_LOCALES,
  resolveLocale,
  getDirectionForLocale,
  createTranslator,
  formatNumber,
  formatDate,
  LOCALE_CATALOGS,
} from '../i18n/index.js'

describe('localization engine & EN/AR catalogs', () => {
  it('resolves locale and automatic RTL/LTR direction reliably', () => {
    assert.equal(resolveLocale('en', 'ar-EG'), 'en')
    assert.equal(resolveLocale('ar', 'en-US'), 'ar')
    assert.equal(resolveLocale('system', 'ar-SA'), 'ar')
    assert.equal(resolveLocale('system', 'ar'), 'ar')
    assert.equal(resolveLocale('system', 'en-US'), 'en')
    assert.equal(resolveLocale('system', 'fr-FR'), 'en')

    assert.equal(getDirectionForLocale('en'), 'ltr')
    assert.equal(getDirectionForLocale('ar'), 'rtl')
    assert.equal(SUPPORTED_LOCALES.ar.nativeName, 'العربية')
  })

  it('supports EN and AR lookups, variable interpolation, and pluralization', () => {
    const tEn = createTranslator('en')
    const tAr = createTranslator('ar')

    assert.equal(tEn('settings.title'), 'Settings')
    assert.equal(tAr('settings.title'), 'الإعدادات')

    assert.equal(
      tEn('settings.features.enabledSummary', { count: 0 }),
      '0 optional modules active'
    )
    assert.equal(
      tEn('settings.features.enabledSummary', { count: 1 }),
      '1 optional module active'
    )
    assert.equal(
      tEn('settings.features.enabledSummary', { count: 3 }),
      '3 optional modules active'
    )

    // Arabic 6-form plural rules via Intl.PluralRules('ar')
    assert.equal(
      tAr('settings.features.enabledSummary', { count: 0 }),
      'لا توجد وحدات اختيارية مفعّلة'
    )
    assert.equal(
      tAr('settings.features.enabledSummary', { count: 1 }),
      'وحدة اختيارية واحدة مفعّلة'
    )
    assert.equal(
      tAr('settings.features.enabledSummary', { count: 2 }),
      'وحدتان اختياريتان مفعّلتان'
    )
    assert.match(tAr('settings.features.enabledSummary', { count: 4 }), /وحدات اختيارية مفعّلة/)
    assert.match(tAr('settings.features.enabledSummary', { count: 12 }), /وحدة اختيارية مفعّلة/)
  })

  it('falls back safely from active locale -> English -> key without throwing', () => {
    const customCatalogs = {
      en: {
        common: { enOnly: 'English Only {{val}}', shared: 'Shared EN' },
      },
      ar: {
        common: { shared: 'مشترك' },
      },
    }

    const tAr = createTranslator('ar', customCatalogs)
    assert.equal(tAr('common.shared'), 'مشترك')
    assert.equal(tAr('common.enOnly', { val: 42 }), 'English Only ٤٢'.replace('٤٢', formatNumber(42, 'ar')))
    assert.equal(tAr('common.does.not.exist'), 'common.does.not.exist')
    assert.equal(tAr(''), '')
    assert.equal(tAr(null), '')
  })

  it('formats numbers and dates according to locale while keeping user content untranslated', () => {
    const enNum = formatNumber(1250, 'en')
    const arNum = formatNumber(1250, 'ar')
    assert.equal(enNum, '1,250')
    assert.notEqual(arNum, '')

    const enDate = formatDate('2026-12-02T12:00:00Z', 'en')
    const arDate = formatDate('2026-12-02T12:00:00Z', 'ar')
    assert.ok(enDate.includes('2026'))
    assert.notEqual(arDate, enDate)

    // Verify every English key across every namespace has a matching Arabic key
    const flattenKeys = (obj, prefix = '') => {
      const keys = []
      for (const [k, v] of Object.entries(obj)) {
        const next = prefix ? `${prefix}.${k}` : k
        if (v && typeof v === 'object') {
          keys.push(...flattenKeys(v, next))
        } else {
          keys.push(next)
        }
      }
      return keys
    }

    const enKeys = new Set(
      flattenKeys(LOCALE_CATALOGS.en).map((k) => k.replace(/_(zero|one|two|few|many|other)$/, ''))
    )
    const arKeys = new Set(
      flattenKeys(LOCALE_CATALOGS.ar).map((k) => k.replace(/_(zero|one|two|few|many|other)$/, ''))
    )
    for (const baseKey of enKeys) {
      assert.ok(arKeys.has(baseKey), `Missing Arabic translation for base key '${baseKey}'`)
    }
  })
})
