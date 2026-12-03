import { Monitor, Moon, Sun, Type } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/Select'
import { useSettings } from '../../context/SettingsContext'
import { cx } from '../../utils/cx'

const THEME_OPTIONS = [
  { value: 'system', labelKey: 'settings.appearance.themeSystem', Icon: Monitor },
  { value: 'light', labelKey: 'settings.appearance.themeLight', Icon: Sun },
  { value: 'dark', labelKey: 'settings.appearance.themeDark', Icon: Moon },
]

const FONT_OPTIONS = [
  { value: 'default', labelKey: 'settings.appearance.fontDefault' },
  { value: 'arabic', labelKey: 'settings.appearance.fontArabic' },
  { value: 'editorial', labelKey: 'settings.appearance.fontEditorial' },
  { value: 'mono', labelKey: 'settings.appearance.fontMono' },
]

const FONT_SIZE_OPTIONS = [
  { value: 'sm', labelKey: 'settings.appearance.fontSizeSm' },
  { value: 'md', labelKey: 'settings.appearance.fontSizeMd' },
  { value: 'lg', labelKey: 'settings.appearance.fontSizeLg' },
]

export default function AppearanceSection({ draft, onPatchDraft }) {
  const { resolvedTheme, t } = useSettings()

  const resolvedModeLabel =
    resolvedTheme === 'dark'
      ? t('settings.appearance.themeDark')
      : t('settings.appearance.themeLight')

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Type className="w-5 h-5 text-primary" aria-hidden="true" />
          <span>{t('settings.appearance.title')}</span>
        </CardTitle>
        <CardDescription>{t('settings.appearance.description')}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Theme Mode */}
        <div className="space-y-2">
          <span className="text-label text-foreground block">
            {t('settings.appearance.themeLabel')}
          </span>
          <div
            role="radiogroup"
            aria-label={t('settings.appearance.themeLabel')}
            className="concentric-outer [--concentric-outer-r:var(--radius-lg)] [--concentric-border:1px] [--concentric-pad:4px] grid grid-cols-1 sm:grid-cols-3 gap-1.5 rounded-lg border border-border bg-surface-muted p-1"
          >
            {THEME_OPTIONS.map(({ value, labelKey, Icon }) => {
              const selected = draft.theme === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onPatchDraft({ theme: value })}
                  className={cx(
                    'concentric-inner flex items-center justify-center gap-2 px-3 py-2 text-body-small font-medium transition-colors cursor-pointer',
                    selected
                      ? 'bg-surface text-foreground shadow-xs font-semibold border border-border'
                      : 'text-muted-foreground hover:text-foreground border border-transparent'
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t(labelKey)}</span>
                </button>
              )
            })}
          </div>
          <p className="text-caption text-muted-foreground">
            {t('settings.appearance.themeResolvedHint', { mode: resolvedModeLabel })}
          </p>
        </div>

        {/* Font Family & Font Size */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="settings-font-select" className="text-label text-foreground block">
              {t('settings.appearance.fontLabel')}
            </label>
            <Select
              value={draft.font}
              onValueChange={(value) => onPatchDraft({ font: value })}
            >
              <SelectTrigger id="settings-font-select" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {t(opt.labelKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label htmlFor="settings-fontsize-select" className="text-label text-foreground block">
              {t('settings.appearance.fontSizeLabel')}
            </label>
            <Select
              value={draft.fontSize}
              onValueChange={(value) => onPatchDraft({ fontSize: value })}
            >
              <SelectTrigger id="settings-fontsize-select" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONT_SIZE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {t(opt.labelKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Mixed-Direction & Typography Preview */}
        <div className="rounded-lg border border-border bg-surface-muted/60 p-4 space-y-2">
          <p className="text-caption font-semibold text-muted-foreground uppercase">
            {t('settings.appearance.previewTitle')}
          </p>
          <p dir="auto" className="text-body-small text-foreground bidi-plaintext">
            {t('settings.appearance.previewProse')}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground">
            <span>{t('settings.appearance.previewMetaLabel')}</span>
            <code className="bidi-isolate-ltr rounded-sm bg-surface px-1.5 py-0.5 border border-border text-foreground font-mono">
              /api/settings • v1.0.0
            </code>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
