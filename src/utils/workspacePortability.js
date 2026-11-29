/**
 * Workspace Portability & Ownership Engine
 * Enables seamless backup, export, and cross-device restoration of Huby data.
 * (HUBY_PRODUCT_VISION.md - Phase 2)
 */

import { downloadFile } from './exportNotebookLM.js'

export const BACKUP_VERSION = '1.0.0'

/**
 * Builds the canonical backup payload from in-memory or fetched collections
 */
export function buildWorkspaceBackup({ profile, tasks = [], notes = [], resources = [], learning = [], library = [] }) {
  return {
    $schema: 'https://huby.app/schema/workspace-v1.json',
    app: 'Huby',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    stats: {
      tasksCount: tasks.length,
      notesCount: notes.length,
      resourcesCount: resources.length,
      learningCount: learning.length,
      libraryCount: library.length,
    },
    data: {
      profile: profile || {},
      tasks,
      notes,
      resources,
      learning,
      library,
    },
  }
}

/**
 * Exports the entire workspace as a formatted JSON backup file
 */
export function exportWorkspaceJSON(workspaceData) {
  const payload = buildWorkspaceBackup(workspaceData)
  const dateStr = new Date().toISOString().slice(0, 10)
  const filename = `huby-workspace-backup-${dateStr}.json`
  const content = JSON.stringify(payload, null, 2)
  downloadFile(filename, content, 'application/json;charset=utf-8')
}

/**
 * Exports all user notes as a single combined Markdown research file
 */
export function exportNotesMarkdown(notes = []) {
  const timestamp = new Date().toLocaleDateString()
  let md = `# Huby Knowledge Base & Notes\n\n`
  md += `> Exported from Huby on ${timestamp} (${notes.length} notes total)\n\n---\n\n`

  if (notes.length === 0) {
    md += `*No notes available to export.*\n`
  } else {
    notes.forEach((note, idx) => {
      md += `## ${idx + 1}. ${note.title}\n`
      if (note.category) md += `*Category: ${note.category}*  \n`
      if (Array.isArray(note.tags) && note.tags.length > 0) {
        md += `*Tags: ${note.tags.map((t) => `#${t}`).join(' ')}*  \n`
      }
      md += `*Updated: ${new Date(note.updatedAt || note.createdAt || Date.now()).toLocaleDateString()}*\n\n`
      md += `${note.content || ''}\n\n`
      md += `---\n\n`
    })
  }

  const dateStr = new Date().toISOString().slice(0, 10)
  downloadFile(`huby-notes-export-${dateStr}.md`, md, 'text/markdown;charset=utf-8')
}

/**
 * Validates a parsed JSON backup object
 * @returns {{ valid: boolean, error?: string, summary?: object, data?: object }}
 */
export function validateBackupPayload(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'File is not a valid JSON object.' }
  }

  // Support both canonical { data: { tasks, ... } } and direct collection map
  const data = parsed.data || parsed

  if (
    !Array.isArray(data.tasks) &&
    !Array.isArray(data.notes) &&
    !Array.isArray(data.resources) &&
    !Array.isArray(data.learning)
  ) {
    return {
      valid: false,
      error: 'Backup file does not contain recognized Huby collections (tasks, notes, resources, or learning).',
    }
  }

  return {
    valid: true,
    summary: {
      tasks: Array.isArray(data.tasks) ? data.tasks.length : 0,
      notes: Array.isArray(data.notes) ? data.notes.length : 0,
      resources: Array.isArray(data.resources) ? data.resources.length : 0,
      learning: Array.isArray(data.learning) ? data.learning.length : 0,
      library: Array.isArray(data.library) ? data.library.length : 0,
      hasProfile: Boolean(data.profile && typeof data.profile === 'object'),
    },
    data: {
      profile: data.profile || null,
      tasks: Array.isArray(data.tasks) ? data.tasks : [],
      notes: Array.isArray(data.notes) ? data.notes : [],
      resources: Array.isArray(data.resources) ? data.resources : [],
      learning: Array.isArray(data.learning) ? data.learning : [],
      library: Array.isArray(data.library) ? data.library : [],
    },
  }
}
