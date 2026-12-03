import { Globe } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/Select'
import { SUPPORTED_LOCALES } from '../../i18n/index.js'
import { useSettings } from '../../context/SettingsContext'

export default function LanguageSection({ draft, onPatchDraft }) {
  const { resolvedLocale, resolvedDir, t, formatNumber, formatDate } = useSettings()

  const localeMeta = SUPPORTED_LOCALES[resolvedLocale]
  const sampleDate = formatDate('2026-12-02T12:00:00Z', { dateStyle: 'full' })
  const sampleNumber = formatNumber(1248.5)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-primary" aria-hidden="true" />
          <span>{t('settings.language.title')}</span>
        </CardTitle>
        <CardDescription>{t('settings.language.description')}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="max-w-sm space-y-2">
          <label htmlFor="settings-language-select" className="text-label text-foreground block">
            {t('settings.language.selectLabel')}
          </label>
          <Select
            value={draft.language}
            onValueChange={(value) => onPatchDraft({ language: value })}
          >
            <SelectTrigger id="settings-language-select" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="system">{t('settings.language.optionSystem')}</SelectItem>
              <SelectItem value="en">{t('settings.language.optionEn')}</SelectItem>
              <SelectItem value="ar">{t('settings.language.optionAr')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-border bg-surface-muted/50 p-4 text-body-small">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <span className="text-muted-foreground">{t('settings.language.activeLocale')}</span>
            <Badge variant="default">
              {localeMeta?.nativeName} (<span className="bidi-isolate-ltr">{resolvedLocale}</span>)
            </Badge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <span className="text-muted-foreground">{t('settings.language.activeDirection')}</span>
            <Badge variant="secondary">
              {resolvedDir === 'rtl' ? t('common.rtl') : t('common.ltr')}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <span className="text-muted-foreground">
              {t('settings.language.numberSampleLabel')}
            </span>
            <span className="font-mono font-semibold text-foreground">{sampleNumber}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <span className="text-muted-foreground">
              {t('settings.language.dateSampleLabel')}
            </span>
            <span className="font-medium text-foreground">{sampleDate}</span>
          </div>
        </div>

        <p className="text-caption text-muted-foreground">
          {t('settings.language.userDataNote')}
        </p>
      </CardContent>
    </Card>
  )
}
