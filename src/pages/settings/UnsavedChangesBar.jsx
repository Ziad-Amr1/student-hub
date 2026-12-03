import { AlertCircle, Loader2 } from 'lucide-react'
import Button from '../../components/ui/Button'
import { useSettings } from '../../context/SettingsContext'

export default function UnsavedChangesBar({ visible, saving = false, onCancel, onSave }) {
  const { t } = useSettings()

  if (!visible) return null

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label={t('settings.unsaved.message')}
      data-testid="unsaved-changes-bar"
      className="fixed start-0 end-0 lg:start-(--active-sidebar-width) lg:end-0 bottom-[calc(var(--layout-mobilenav-height)+env(safe-area-inset-bottom,0px))] lg:bottom-0 z-(--z-action-bar) border-t border-border bg-surface/95 backdrop-blur-sm shadow-lg px-4 py-3 md:px-6 lg:px-8 lg:pb-[calc(var(--space-3)+env(safe-area-inset-bottom,0px))]"
    >
      <div className="w-full max-w-(--layout-container-max) flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <AlertCircle className="w-4 h-4 text-warning shrink-0" aria-hidden="true" />
          <span className="text-body-small font-medium text-foreground">
            {t('settings.unsaved.message')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={saving}
          >
            {t('settings.unsaved.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={onSave}
            disabled={saving}
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{saving ? t('settings.unsaved.saving') : t('settings.unsaved.save')}</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
