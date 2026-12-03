import { createHash } from 'node:crypto'
import { MIGRATIONS } from '../db/schema.js'

export const BACKUP_FORMAT_VERSION = 1

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex')
}

export function currentSchemaVersion() {
  return Math.max(0, ...MIGRATIONS.map((m) => m.id))
}

export function buildManifest({
  backupId,
  createdAt,
  schemaVersion = currentSchemaVersion(),
  recordCounts,
  db,
  workspace,
  files = [],
  note = null,
}) {
  return {
    backupId,
    createdAt,
    appName: 'huby',
    backupFormatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion,
    recordCounts,
    db,
    workspace,
    files,
    note: note || null,
  }
}
