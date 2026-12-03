import {
  BookA,
  CloudSun,
  Headphones,
  Layers,
  Mic,
  RotateCcw,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import { FEATURE_REGISTRY, isFeatureEnabled } from '../../config/featureRegistry'
import { useSettings } from '../../context/SettingsContext'
import { cx } from '../../utils/cx'

const ICON_BY_NAME = {
  Wallet,
  BookA,
  Layers,
  Headphones,
  Mic,
  CloudSun,
}

export default function FeaturesSection({ draft, onToggleFeature, onResetFeatures }) {
  const { t } = useSettings()

  const enabledCount = FEATURE_REGISTRY.filter((def) =>
    isFeatureEnabled(draft.enabledFeatures, def.id)
  ).length

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-primary" aria-hidden="true" />
              <span>{t('settings.features.title')}</span>
            </CardTitle>
            <CardDescription>{t('settings.features.description')}</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Badge variant="default">
              {t('settings.features.enabledSummary', { count: enabledCount })}
            </Badge>
            <Button variant="outline" size="sm" onClick={onResetFeatures}>
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('settings.features.resetButton')}</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
        {FEATURE_REGISTRY.map((feature) => {
          const Icon = ICON_BY_NAME[feature.iconName] || SlidersHorizontal
          const enabled = isFeatureEnabled(draft.enabledFeatures, feature.id)
          const title = t(feature.titleKey)
          const hasDeps = feature.dependencies.length > 0
          const hasOptional = feature.optionalIntegrations.length > 0

          return (
            <div
              key={feature.id}
              className={cx(
                'min-w-0 flex flex-col justify-between gap-3 rounded-lg border p-4 transition-colors',
                enabled
                  ? 'border-primary/40 bg-primary-soft/25'
                  : 'border-border bg-surface-muted/40'
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-md bg-surface border border-border flex items-center justify-center shrink-0 text-primary">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="text-body-small font-semibold text-foreground">{title}</h4>
                      {feature.status === 'planned' && (
                        <Badge variant="outline" size="sm">
                          {t('settings.features.futureBadge')}
                        </Badge>
                      )}
                    </div>
                    <p className="text-caption text-muted-foreground">
                      {t(feature.descriptionKey)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={t('settings.features.toggleAria', { name: title })}
                  onClick={() => onToggleFeature(feature.id, !enabled)}
                  className={cx(
                    'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors p-0.5',
                    enabled
                      ? 'bg-primary border-primary justify-end'
                      : 'bg-secondary border-input justify-start'
                  )}
                >
                  <span
                    className={cx(
                      'block h-4 w-4 rounded-full shadow-xs transition-transform',
                      enabled ? 'bg-primary-foreground' : 'bg-foreground/70'
                    )}
                  />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60 text-caption text-muted-foreground">
                <Badge variant={enabled ? 'success' : 'secondary'} size="sm">
                  {enabled ? t('common.enabled') : t('common.disabled')}
                </Badge>
                {hasDeps ? (
                  <span>
                    {t('settings.features.dependenciesLabel')}{' '}
                    {feature.dependencies
                      .map((dep) => t(`features.${dep}.title`))
                      .join(', ')}
                  </span>
                ) : (
                  <span>{t('settings.features.standaloneNote')}</span>
                )}
                {hasOptional && (
                  <span>
                    • {t('settings.features.optionalLinkLabel')}{' '}
                    {feature.optionalIntegrations
                      .map((opt) => t(`features.${opt}.title`))
                      .join(', ')}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
