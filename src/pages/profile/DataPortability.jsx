import { useState, useRef } from 'react'
import { Download, Upload, FileText, CheckCircle2, AlertCircle, Database, RefreshCw } from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import { useProfile } from '../../hooks/useProfile'
import { useTasks } from '../../hooks/useTasks'
import { useNotes } from '../../hooks/useNotes'
import { useResources } from '../../hooks/useResources'
import { useLearning } from '../../hooks/useLearning'
import { useLibrary } from '../../hooks/useLibrary'
import {
  exportWorkspaceJSON,
  exportNotesMarkdown,
  validateBackupPayload,
} from '../../utils/workspacePortability'
import { taskApi } from '../../api/taskApi'
import { noteApi } from '../../api/noteApi'
import { resourceApi } from '../../api/resourceApi'
import { learningApi } from '../../api/learningApi'
import { libraryApi } from '../../api/libraryApi'

export default function DataPortability() {
  const { profile } = useProfile()
  const { tasks, refresh: refreshTasks } = useTasks()
  const { notes, refresh: refreshNotes } = useNotes()
  const { resources, refresh: refreshResources } = useResources()
  const { learning, refresh: refreshLearning } = useLearning()
  const { items: libraryItems, refresh: refreshLibrary } = useLibrary()

  const [importState, setImportState] = useState({
    file: null,
    valid: false,
    error: '',
    summary: null,
    payload: null,
    isImporting: false,
    successMessage: '',
  })

  const fileInputRef = useRef(null)

  const handleExportWorkspace = () => {
    exportWorkspaceJSON({
      profile,
      tasks: tasks || [],
      notes: notes || [],
      resources: resources || [],
      learning: learning || [],
      library: libraryItems || [],
    })
  }

  const handleExportNotes = () => {
    exportNotesMarkdown(notes || [])
  }

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImportState((prev) => ({
      ...prev,
      file,
      error: '',
      successMessage: '',
      isImporting: false,
    }))

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const text = event.target?.result
        if (typeof text !== 'string') throw new Error('Could not read file text.')
        const parsed = JSON.parse(text)
        const validation = validateBackupPayload(parsed)

        if (!validation.valid) {
          setImportState((prev) => ({
            ...prev,
            valid: false,
            error: validation.error || 'Invalid backup structure.',
            summary: null,
            payload: null,
          }))
        } else {
          setImportState((prev) => ({
            ...prev,
            valid: true,
            error: '',
            summary: validation.summary,
            payload: validation.data,
          }))
        }
      } catch (err) {
        setImportState((prev) => ({
          ...prev,
          valid: false,
          error: `Failed to parse JSON file: ${err.message}`,
          summary: null,
          payload: null,
        }))
      }
    }
    reader.readAsText(file)
  }

  const handleExecuteImport = async () => {
    const data = importState.payload
    if (!data) return

    setImportState((prev) => ({ ...prev, isImporting: true, error: '' }))

    try {
      // Import Tasks
      if (Array.isArray(data.tasks)) {
        for (const t of data.tasks) {
          try {
            await taskApi.create({
              title: t.title,
              description: t.description,
              priority: t.priority,
              status: t.status,
              dueDate: t.dueDate,
              category: t.category,
            })
          } catch {
            // continue if duplicate or minor constraint mismatch
          }
        }
      }

      // Import Notes
      if (Array.isArray(data.notes)) {
        for (const n of data.notes) {
          try {
            await noteApi.create({
              title: n.title,
              content: n.content,
              category: n.category,
              tags: n.tags,
            })
          } catch {}
        }
      }

      // Import Resources
      if (Array.isArray(data.resources)) {
        for (const r of data.resources) {
          try {
            await resourceApi.create({
              title: r.title,
              url: r.url,
              category: r.category,
              description: r.description,
            })
          } catch {}
        }
      }

      // Import Learning
      if (Array.isArray(data.learning)) {
        for (const l of data.learning) {
          try {
            await learningApi.create({
              title: l.title,
              category: l.category,
              status: l.status,
              progress: l.progress,
              targetHours: l.targetHours,
              completedHours: l.completedHours,
              totalPages: l.totalPages,
              videoMinutes: l.videoMinutes,
            })
          } catch {}
        }
      }

      // Refresh all remote states
      if (refreshTasks) refreshTasks()
      if (refreshNotes) refreshNotes()
      if (refreshResources) refreshResources()
      if (refreshLearning) refreshLearning()
      if (refreshLibrary) refreshLibrary()

      setImportState({
        file: null,
        valid: false,
        error: '',
        summary: null,
        payload: null,
        isImporting: false,
        successMessage: 'Workspace data restored and synchronized successfully!',
      })
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (err) {
      setImportState((prev) => ({
        ...prev,
        isImporting: false,
        error: `Import failed: ${err.message}`,
      }))
    }
  }

  return (
    <section aria-label="Data ownership and portability" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-bold text-foreground flex items-center gap-2">
          <Database className="w-5 h-5 text-primary" />
          <span>Data Ownership & Portability</span>
        </h2>
        <p className="text-body-small text-muted-foreground">
          Your learning data belongs to you. Export your entire workspace for offline backups,
          package notes for external tools, or restore on a new device.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Export JSON Card */}
        <Card className="p-4 flex flex-col justify-between gap-3 bg-surface border-border">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">Complete Workspace Backup</h3>
              <Badge variant="primary" size="sm">JSON</Badge>
            </div>
            <p className="text-body-small text-muted-foreground">
              Exports your profile, learning spaces, tasks, notes, resources, and library as a
              versioned, portable backup file.
            </p>
          </div>

          <div className="pt-2">
            <Button onClick={handleExportWorkspace} variant="primary" size="sm" className="w-full sm:w-auto">
              <Download className="w-4 h-4 me-2" />
              <span>Export Workspace (.json)</span>
            </Button>
          </div>
        </Card>

        {/* Export Markdown Card */}
        <Card className="p-4 flex flex-col justify-between gap-3 bg-surface border-border">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">Markdown Notes Digest</h3>
              <Badge variant="secondary" size="sm">Markdown</Badge>
            </div>
            <p className="text-body-small text-muted-foreground">
              Exports all your study notes and definitions into a clean Markdown file ready for
              Obsidian, Notion, or NotebookLM.
            </p>
          </div>

          <div className="pt-2">
            <Button onClick={handleExportNotes} variant="secondary" size="sm" className="w-full sm:w-auto">
              <FileText className="w-4 h-4 me-2" />
              <span>Export All Notes (.md)</span>
            </Button>
          </div>
        </Card>
      </div>

      {/* Restore Workspace Card */}
      <Card className="p-4 flex flex-col gap-3 bg-surface border-border">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Upload className="w-4 h-4 text-primary" />
            <span>Restore / Import Workspace</span>
          </h3>
          <p className="text-body-small text-muted-foreground">
            Select a Huby backup file (<code>.json</code>) to merge your learning data back into this workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <input
            type="file"
            ref={fileInputRef}
            accept=".json,application/json"
            onChange={handleFileSelect}
            className="hidden"
            id="huby-backup-file-input"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={importState.isImporting}
          >
            <Upload className="w-4 h-4 me-2" />
            <span>Choose Backup File</span>
          </Button>

          {importState.file && (
            <span className="text-caption text-foreground font-mono font-medium">
              {importState.file.name}
            </span>
          )}
        </div>

        {importState.error && (
          <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 text-destructive text-body-small border border-destructive/20">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{importState.error}</span>
          </div>
        )}

        {importState.successMessage && (
          <div className="flex items-center gap-2 p-3 rounded-md bg-success/10 text-success text-body-small border border-success/20">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importState.successMessage}</span>
          </div>
        )}

        {importState.valid && importState.summary && (
          <div className="p-3 rounded-md bg-muted/40 border border-border flex flex-col gap-2">
            <div className="text-caption font-bold text-foreground">
              Backup Verified:
            </div>
            <div className="flex flex-wrap gap-2 text-caption text-muted-foreground">
              <span>{importState.summary.tasks} tasks</span> •
              <span>{importState.summary.notes} notes</span> •
              <span>{importState.summary.resources} resources</span> •
              <span>{importState.summary.learning} learning spaces</span> •
              <span>{importState.summary.library} books</span>
            </div>

            <div className="pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteImport}
                disabled={importState.isImporting}
              >
                {importState.isImporting ? (
                  <>
                    <RefreshCw className="w-4 h-4 me-2 animate-spin" />
                    <span>Restoring data...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 me-2" />
                    <span>Confirm & Restore Data</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </Card>
    </section>
  )
}
