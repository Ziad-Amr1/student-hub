/**
 * NotebookLM & AI Study Pack Export Utility
 * Generates structured, high-context Markdown documents optimized for
 * Google NotebookLM, Claude Projects, and ChatGPT study workflows.
 * (HUBY_PRODUCT_VISION.md - Phase 5)
 */

export function downloadFile(filename, content, mimeType = 'text/markdown;charset=utf-8') {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function sanitizeFilename(name) {
  return (name || 'learning-space')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Generates a clean, comprehensive study markdown document for a Learning Space
 */
export function generateNotebookLMStudyPack({ entry, linkedNotes = [], linkedResources = [] }) {
  const timestamp = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  let doc = `# ${entry.title || 'Learning Space'} — Study Pack\n\n`
  doc += `> **Source:** Huby Personal Learning Environment\n`
  doc += `> **Export Date:** ${timestamp}\n`
  doc += `> **Designed For:** Google NotebookLM, Claude Projects, and AI Study Companions\n\n`
  doc += `---\n\n`

  // 1. Overview
  doc += `## 1. Overview & Learning Context\n\n`
  doc += `- **Goal / Subject:** ${entry.title}\n`
  doc += `- **Category:** ${entry.category || 'General'}\n`
  doc += `- **Status:** ${entry.status || 'in-progress'}\n`
  doc += `- **Current Progress:** ${entry.progress || 0}%\n`

  if (entry.targetHours || entry.completedHours) {
    doc += `- **Time Tracked:** ${entry.completedHours || 0}h completed / ${entry.targetHours || 0}h target\n`
  }
  if (entry.totalPages) {
    doc += `- **Total Book Pages:** ${entry.totalPages} pages\n`
  }
  if (entry.videoMinutes) {
    doc += `- **Course Duration:** ${entry.videoMinutes} minutes\n`
  }
  doc += `\n---\n\n`

  // 2. Reference Resources
  doc += `## 2. Primary Study Resources & Citations\n\n`
  if (linkedResources.length === 0) {
    doc += `*No external resources were linked to this learning space yet.*\n\n`
  } else {
    linkedResources.forEach((res, i) => {
      doc += `### Source ${i + 1}: ${res.title}\n`
      doc += `- **URL / Reference:** ${res.url}\n`
      doc += `- **Type:** ${res.category || 'Resource'}\n`
      if (res.description) {
        doc += `- **Summary:** ${res.description}\n`
      }
      doc += `\n`
    })
  }
  doc += `---\n\n`

  // 3. Study Notes
  doc += `## 3. Synthesized Notes & Course Content\n\n`
  if (linkedNotes.length === 0) {
    doc += `*No notes were linked to this learning space yet.*\n\n`
  } else {
    linkedNotes.forEach((note, i) => {
      doc += `### Note ${i + 1}: ${note.title}\n`
      if (note.category) {
        doc += `*Category: ${note.category}*\n`
      }
      if (Array.isArray(note.tags) && note.tags.length > 0) {
        doc += `*Tags: ${note.tags.map(t => `#${t}`).join(' ')}*\n`
      }
      doc += `\n`
      doc += `${note.content || '*(Empty note)*'}\n\n`
      doc += `---\n\n`
    })
  }

  // 4. AI Synthesis & Flashcard Prompt Guide
  doc += `## 4. NotebookLM Prompting Guide\n\n`
  doc += `Copy and paste any of the following prompts into your NotebookLM or AI assistant:\n\n`
  doc += `1. *"Based on these study notes, generate a 10-question multiple choice quiz with detailed answer explanations."*\n`
  doc += `2. *"Create an executive summary and mental model of the core concepts in this learning space."*\n`
  doc += `3. *"Identify any gaps or weak spots in these notes that a learner should explore deeper."*\n`
  doc += `4. *"Generate active-recall flashcard pairs (Front / Back) covering the key terms."*\n`

  return doc
}

/**
 * Triggers browser download of the NotebookLM markdown pack
 */
export function exportLearningSpaceToNotebookLM(entry, linkedNotes = [], linkedResources = []) {
  const content = generateNotebookLMStudyPack({ entry, linkedNotes, linkedResources })
  const filename = `${sanitizeFilename(entry.title)}-notebooklm-pack.md`
  downloadFile(filename, content, 'text/markdown;charset=utf-8')
}
