import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateNotebookLMStudyPack } from '../utils/exportNotebookLM.js'
import {
  buildWorkspaceBackup,
  validateBackupPayload,
} from '../utils/workspacePortability.js'

test('generateNotebookLMStudyPack produces structured Markdown with context, resources, notes, and AI prompts', () => {
  const entry = {
    title: 'Distributed Systems 101',
    category: 'course',
    status: 'in-progress',
    progress: 45,
    completedHours: 12,
    targetHours: 30,
  }

  const linkedResources = [
    {
      title: 'Raft Consensus Paper',
      url: 'https://raft.github.io/raft.pdf',
      category: 'article',
      description: 'In Search of an Understandable Consensus Algorithm',
    },
  ]

  const linkedNotes = [
    {
      title: 'Leader Election & Heartbeats',
      category: 'Lecture Notes',
      tags: ['raft', 'consensus', 'networking'],
      content: 'Nodes start as followers. If no heartbeat is received within election timeout, state becomes candidate.',
    },
  ]

  const output = generateNotebookLMStudyPack({ entry, linkedNotes, linkedResources })

  assert.ok(output.includes('# Distributed Systems 101 — Study Pack'))
  assert.ok(output.includes('Goal / Subject:** Distributed Systems 101'))
  assert.ok(output.includes('Progress:** 45%'))
  assert.ok(output.includes('Raft Consensus Paper'))
  assert.ok(output.includes('https://raft.github.io/raft.pdf'))
  assert.ok(output.includes('Leader Election & Heartbeats'))
  assert.ok(output.includes('#raft #consensus #networking'))
  assert.ok(output.includes('Nodes start as followers'))
  assert.ok(output.includes('NotebookLM Prompting Guide'))
})

test('buildWorkspaceBackup packages workspace data with schema, version, and statistics', () => {
  const profile = { name: 'Ziad', bio: 'CS Student' }
  const tasks = [{ id: 't1', title: 'Task 1' }]
  const notes = [{ id: 'n1', title: 'Note 1' }]
  const resources = [{ id: 'r1', title: 'Res 1' }]
  const learning = [{ id: 'l1', title: 'Goal 1' }]

  const backup = buildWorkspaceBackup({ profile, tasks, notes, resources, learning })

  assert.equal(backup.app, 'Huby')
  assert.equal(backup.version, '1.0.0')
  assert.equal(backup.stats.tasksCount, 1)
  assert.equal(backup.stats.notesCount, 1)
  assert.equal(backup.stats.resourcesCount, 1)
  assert.equal(backup.stats.learningCount, 1)
  assert.equal(backup.data.profile.name, 'Ziad')
  assert.deepEqual(backup.data.tasks, tasks)
})

test('validateBackupPayload accepts valid Huby backup structures', () => {
  const validPayload = {
    app: 'Huby',
    version: '1.0.0',
    data: {
      tasks: [{ id: 't1', title: 'Task' }],
      notes: [{ id: 'n1', title: 'Note' }],
      resources: [],
      learning: [],
    },
  }

  const result = validateBackupPayload(validPayload)
  assert.equal(result.valid, true)
  assert.equal(result.summary.tasks, 1)
  assert.equal(result.summary.notes, 1)
  assert.equal(result.summary.resources, 0)
})

test('validateBackupPayload rejects corrupted or non-Huby payloads', () => {
  const invalidPayload1 = null
  const res1 = validateBackupPayload(invalidPayload1)
  assert.equal(res1.valid, false)

  const invalidPayload2 = { foo: 'bar' }
  const res2 = validateBackupPayload(invalidPayload2)
  assert.equal(res2.valid, false)
})
