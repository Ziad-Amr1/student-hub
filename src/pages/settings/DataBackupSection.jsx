import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  CheckCircle2,
  Database,
  Download,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react'
import { backupApi } from '../../api/backupApi'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Dialog from '../../components/ui/Dialog'
import ErrorBanner from '../../components/ui/ErrorBanner'
import Input from '../../components/ui/Input'
import { useSettings } from '../../context/SettingsContext'
import { cx } from '../../utils/cx'

function formatBytes(bytes, formatNumber) {
  if (!Number.isFinite(bytes) || bytes < 1024) {
    return `${formatNumber(bytes || 0)} B`
  }
  if (bytes < 1024 * 1024) {
    return `${formatNumber(Math.round((bytes / 1024) * 10) / 10)} KB`
  }
  return `${formatNumber(Math.round((bytes / (1024 * 1024)) * 10) / 10)} MB`
}

export default function DataBackupSection() {
  const { t, formatDate, formatNumber } = useSettings()

  const [backups, setBackups] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [note, setNote] = useState('')
  const [creating, setCreating] = useState(false)
  const [validating, setValidating] = useState(false)
  const [applying, setApplying] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [staged, setStaged] = useState(null)
  const [restoreMode, setRestoreMode] = useState('merge')
  const [conflictPolicy, setConflictPolicy] = useState('skip')

  const fileInputRef = useRef(null)

  const refreshList = useCallback(async () => {
    setLoadingList(true)
    try {
      const list = await backupApi.list()
      setBackups(Array.isArray(list) ? list : [])
    } catch (err) {
      setError(t('settings.data.actionError', { message: err?.message || 'Error' }))
    } finally {
      setLoadingList(false)
    }
  }, [t])

  useEffect(() => {
    refreshList()
  }, [refreshList])

  const handleCreate = async () => {
    if (creating) return
    setCreating(true)
    setError('')
    setSuccessMsg('')
    try {
      await backupApi.create(note)
      setNote('')
      setSuccessMsg(t('settings.data.createSuccess'))
      await refreshList()
    } catch (err) {
      setError(t('settings.data.actionError', { message: err?.message || 'Error' }))
    } finally {
      setCreating(false)
    }
  }

  const handleValidateStored = async (id) => {
    setValidating(true)
    setError('')
    setSuccessMsg('')
    try {
      const res = await backupApi.validateStored(id)
      setRestoreMode('merge')
      setConflictPolicy('skip')
      setStaged(res)
    } catch (err) {
      setError(t('settings.data.actionError', { message: err?.message || 'Error' }))
    } finally {
      setValidating(false)
    }
  }

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setValidating(true)
    setError('')
    setSuccessMsg('')
    try {
      const res = await backupApi.validateFile(file)
      setRestoreMode('merge')
      setConflictPolicy('skip')
      setStaged(res)
    } catch (err) {
      setError(t('settings.data.actionError', { message: err?.message || 'Error' }))
    } finally {
      setValidating(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleClosePreview = async () => {
    if (applying) return
    const current = staged
    setStaged(null)
    if (current?.opId) {
      try {
        await backupApi.cancel(current.opId)
      } catch {
        // ignore cancel cleanup failure
      }
    }
  }

  const handleApplyRestore = async () => {
    if (!staged?.opId || applying) return
    setApplying(true)
    setError('')
    try {
      await backupApi.apply(staged.opId, {
        mode: restoreMode,
        conflict: conflictPolicy,
      })
      setStaged(null)
      setSuccessMsg(t('settings.data.restoreSuccess'))
      window.setTimeout(() => {
        window.location.reload()
      }, 1000)
    } catch (err) {
      setError(t('settings.data.actionError', { message: err?.message || 'Error' }))
    } finally {
      setApplying(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const id = deleteTarget.id
    setDeleteTarget(null)
    setError('')
    setSuccessMsg('')
    try {
      await backupApi.remove(id)
      await refreshList()
    } catch (err) {
      setError(t('settings.data.actionError', { message: err?.message || 'Error' }))
    }
  }

  const previewRows = staged?.preview?.tables ? Object.entries(staged.preview.tables) : []

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="w-5 h-5 text-primary" aria-hidden="true" />
          <span>{t('settings.data.title')}</span>
        </CardTitle>
        <CardDescription>{t('settings.data.description')}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 min-w-0">
        {error && <ErrorBanner message={error} />}

        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-md border border-success/40 bg-success-soft px-3 py-2 text-body-small text-success-strong"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Create Server Backup + Restore from File */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border bg-surface-muted/40 p-4 space-y-3 min-w-0">
            <div className="space-y-1">
              <h4 className="text-body-small font-semibold text-foreground flex items-center gap-2">
                <Archive className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                <span>{t('settings.data.createTitle')}</span>
              </h4>
              <p className="text-caption text-muted-foreground">
                {t('settings.data.createDescription')}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('settings.data.notePlaceholder')}
                aria-label={t('settings.data.notePlaceholder')}
                disabled={creating}
                className="flex-1 min-w-0"
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleCreate}
                disabled={creating}
                className="shrink-0"
              >
                {creating ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {creating ? t('settings.data.creatingButton') : t('settings.data.createButton')}
                </span>
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-surface-muted/40 p-4 flex flex-col justify-between gap-3 min-w-0">
            <div className="space-y-1">
              <h4 className="text-body-small font-semibold text-foreground flex items-center gap-2">
                <Upload className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                <span>{t('settings.data.uploadTitle')}</span>
              </h4>
              <p className="text-caption text-muted-foreground">
                {t('settings.data.uploadDescription')}
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip,application/zip"
                onChange={handleFileChange}
                className="hidden"
                aria-label={t('settings.data.uploadButton')}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={validating}
              >
                {validating ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {validating ? t('settings.data.validatingLabel') : t('settings.data.uploadButton')}
                </span>
              </Button>
            </div>
          </div>
        </div>

        {/* Saved Server Backups List */}
        <div className="space-y-2.5">
          <h4 className="text-label text-foreground">{t('settings.data.listTitle')}</h4>

          {loadingList ? (
            <div className="rounded-lg border border-border bg-surface-muted/30 p-4 text-body-small text-muted-foreground flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{t('common.loading')}</span>
            </div>
          ) : backups.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-body-small text-muted-foreground">
              {t('settings.data.listEmpty')}
            </div>
          ) : (
            <ul className="space-y-2">
              {backups.map((item) => {
                const totalRecords = item.recordCounts
                  ? Object.values(item.recordCounts).reduce((sum, n) => sum + (Number(n) || 0), 0)
                  : 0
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3 min-w-0"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-body-small font-medium text-foreground">
                          {formatDate(item.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                        <Badge variant="secondary" size="sm">
                          {formatBytes(item.size, formatNumber)}
                        </Badge>
                        {item.corrupt ? (
                          <Badge variant="destructive" size="sm">
                            {t('settings.data.corruptBadge')}
                          </Badge>
                        ) : (
                          <>
                            <Badge variant="outline" size="sm">
                              {t('settings.data.schemaLabel', {
                                version: formatNumber(item.schemaVersion || 0),
                              })}
                            </Badge>
                            <Badge variant="default" size="sm">
                              {t('settings.data.recordsCount', { count: totalRecords })}
                            </Badge>
                          </>
                        )}
                      </div>
                      {item.note && (
                        <p className="text-caption text-muted-foreground truncate">{item.note}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        as="a"
                        href={backupApi.downloadUrl(item.id)}
                        download={item.id}
                        variant="outline"
                        size="sm"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('settings.data.downloadAction')}</span>
                      </Button>

                      {!item.corrupt && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => handleValidateStored(item.id)}
                          disabled={validating}
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('settings.data.restoreAction')}</span>
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`${t('settings.data.deleteAction')} ${item.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-destructive" aria-hidden="true" />
                        <span>{t('settings.data.deleteAction')}</span>
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Profile Portability Link */}
        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-body-small font-medium text-foreground">
              {t('settings.data.portabilityCardTitle')}
            </p>
            <p className="text-caption text-muted-foreground">
              {t('settings.data.portabilityCardDescription')}
            </p>
          </div>
          <Button as={Link} to="/profile" variant="outline" size="sm">
            <span>{t('settings.data.portabilityLink')}</span>
            <ArrowRight className="w-4 h-4 rtl:scale-x-[-1]" aria-hidden="true" />
          </Button>
        </div>
      </CardContent>

      {/* Restore Preview Dialog */}
      <Dialog
        open={Boolean(staged)}
        onClose={handleClosePreview}
        title={t('settings.data.previewTitle')}
        description={t('settings.data.previewDescription')}
      >
        {staged && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground">
              <Badge variant="outline" size="sm">
                {t('settings.data.schemaLabel', {
                  version: formatNumber(staged.manifest?.schemaVersion || 0),
                })}
              </Badge>
              <Badge variant="secondary" size="sm">
                {t('settings.data.previewFilesCount', {
                  count: staged.preview?.files || 0,
                })}
              </Badge>
            </div>

            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-start text-caption">
                <thead className="bg-surface-muted/70 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="py-2 px-3 text-start font-medium">
                      {t('settings.data.previewTableCol')}
                    </th>
                    <th className="py-2 px-3 text-end font-medium">
                      {t('settings.data.previewIncomingCol')}
                    </th>
                    <th className="py-2 px-3 text-end font-medium">
                      {t('settings.data.previewConflictsCol')}
                    </th>
                    <th className="py-2 px-3 text-end font-medium">
                      {t('settings.data.previewNewCol')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {previewRows.map(([table, counts]) => (
                    <tr key={table}>
                      <td className="py-2 px-3 font-medium text-foreground">
                        {t(`settings.data.tables.${table}`)}
                      </td>
                      <td className="py-2 px-3 text-end font-mono">
                        {formatNumber(counts.incoming)}
                      </td>
                      <td className="py-2 px-3 text-end font-mono">
                        {formatNumber(counts.conflicts)}
                      </td>
                      <td className="py-2 px-3 text-end font-mono">
                        {formatNumber(counts.new)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Restore Mode */}
            <div className="space-y-2">
              <span className="text-label text-foreground block">
                {t('settings.data.modeLabel')}
              </span>
              <div className="grid grid-cols-1 gap-2">
                {[
                  {
                    value: 'merge',
                    title: t('settings.data.modeMerge'),
                    hint: t('settings.data.modeMergeHint'),
                  },
                  {
                    value: 'replace',
                    title: t('settings.data.modeReplace'),
                    hint: t('settings.data.modeReplaceHint'),
                  },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={cx(
                      'flex items-start gap-2.5 rounded-md border p-3 cursor-pointer transition-colors',
                      restoreMode === opt.value
                        ? 'border-primary bg-primary-soft/20'
                        : 'border-border bg-surface'
                    )}
                  >
                    <input
                      type="radio"
                      name="restore-mode"
                      value={opt.value}
                      checked={restoreMode === opt.value}
                      onChange={() => setRestoreMode(opt.value)}
                      className="mt-1"
                    />
                    <div className="space-y-0.5">
                      <span className="text-body-small font-medium text-foreground block">
                        {opt.title}
                      </span>
                      <span className="text-caption text-muted-foreground block">{opt.hint}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {restoreMode === 'replace' ? (
              <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive-soft p-3 text-caption text-destructive-strong">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t('settings.data.replaceWarning')}</span>
              </div>
            ) : (
              <div className="space-y-2">
                <span className="text-label text-foreground block">
                  {t('settings.data.conflictLabel')}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    {
                      value: 'skip',
                      title: t('settings.data.conflictSkip'),
                      hint: t('settings.data.conflictSkipHint'),
                    },
                    {
                      value: 'overwrite',
                      title: t('settings.data.conflictOverwrite'),
                      hint: t('settings.data.conflictOverwriteHint'),
                    },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className={cx(
                        'flex items-start gap-2 rounded-md border p-2.5 cursor-pointer transition-colors',
                        conflictPolicy === opt.value
                          ? 'border-primary bg-primary-soft/20'
                          : 'border-border bg-surface'
                      )}
                    >
                      <input
                        type="radio"
                        name="conflict-policy"
                        value={opt.value}
                        checked={conflictPolicy === opt.value}
                        onChange={() => setConflictPolicy(opt.value)}
                        className="mt-0.5"
                      />
                      <div className="space-y-0.5">
                        <span className="text-caption font-semibold text-foreground block">
                          {opt.title}
                        </span>
                        <span className="text-caption text-muted-foreground block">{opt.hint}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClosePreview}
                disabled={applying}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="button"
                variant={restoreMode === 'replace' ? 'destructive' : 'primary'}
                size="sm"
                onClick={handleApplyRestore}
                disabled={applying}
              >
                {applying && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>
                  {applying
                    ? t('settings.data.restoringLabel')
                    : t('settings.data.confirmRestore')}
                </span>
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={t('settings.data.deleteDialogTitle')}
        message={t('settings.data.deleteDialogMessage', { id: deleteTarget?.id || '' })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('settings.data.deleteConfirm')}
      />
    </Card>
  )
}
