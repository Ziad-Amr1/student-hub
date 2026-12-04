import { randomUUID } from 'node:crypto'
import {
  closeSync,
  existsSync,
  fsyncSync,
  lstatSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeSync,
} from 'node:fs'
import { join, relative } from 'node:path'
import { unzipSync, zipSync } from 'fflate'
import { getDatabase } from '../db/init.js'
import { TABLES } from '../db/schema.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureDirs, getDataPaths } from './backupPaths.js'
import { buildManifest, currentSchemaVersion, sha256 } from './manifest.js'

const BACKUP_ID_REGEX = /^huby-backup-[0-9]{8}-[0-9]{6}-[0-9a-f]{8}\.zip$/

function formatFileTimestamp(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
  )
}

function collectFiles(rootDir, currentDir = rootDir, acc = []) {
  if (!existsSync(currentDir)) return acc
  const entries = readdirSync(currentDir, { withFileTypes: true })
  for (const entry of entries) {
    const fullPath = join(currentDir, entry.name)
    const stat = lstatSync(fullPath)
    if (stat.isSymbolicLink()) continue
    if (stat.isDirectory()) {
      collectFiles(rootDir, fullPath, acc)
    } else if (stat.isFile()) {
      const relPosix = relative(rootDir, fullPath).split('\\').join('/')
      acc.push({ fullPath, zipPath: `files/${relPosix}` })
    }
  }
  return acc
}

function writeFileAtomically(finalPath, buffer) {
  const partialPath = `${finalPath}.partial`
  const fd = openSync(partialPath, 'w')
  try {
    writeSync(fd, buffer, 0, buffer.length)
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
  renameSync(partialPath, finalPath)
}

export function createBackup({ dbPath, note } = {}) {
  const paths = ensureDirs({ dbPath })
  const backupId = randomUUID()
  const now = new Date()
  const fileName = `huby-backup-${formatFileTimestamp(now)}-${backupId.slice(0, 8)}.zip`
  const db = getDatabase()

  const tmpDbPath = join(paths.recoveryDir, `tmp_${backupId}.db`)
  let dbBytes
  try {
    const escaped = tmpDbPath.replace(/'/g, "''")
    db.exec(`VACUUM INTO '${escaped}'`)
    dbBytes = readFileSync(tmpDbPath)
  } finally {
    rmSync(tmpDbPath, { force: true })
  }

  const existingTables = new Set(
    db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
      .all()
      .map((r) => r.name)
  )
  const dbVersion = existingTables.has('schema_migrations')
    ? db.prepare('SELECT MAX(id) AS v FROM schema_migrations').get()?.v
    : null

  const workspace = {}
  const recordCounts = {}
  for (const table of TABLES) {
    if (!existingTables.has(table)) continue
    const rows = db.prepare(`SELECT * FROM "${table}"`).all()
    workspace[table] = rows
    recordCounts[table] = rows.length
  }
  const workspaceBytes = Buffer.from(JSON.stringify(workspace, null, 2), 'utf8')

  const filesMeta = []
  const zipEntries = {
    'data/huby.snapshot.db': new Uint8Array(dbBytes),
    'data/workspace.json': new Uint8Array(workspaceBytes),
  }

  const discovered = collectFiles(paths.filesDir)
  for (const { fullPath, zipPath } of discovered) {
    const fileBuf = readFileSync(fullPath)
    zipEntries[zipPath] = new Uint8Array(fileBuf)
    filesMeta.push({
      path: zipPath,
      size: fileBuf.length,
      sha256: sha256(fileBuf),
    })
  }

  const normalizedNote = typeof note === 'string' && note.trim() ? note.trim() : null

  const manifest = buildManifest({
    backupId,
    createdAt: now.toISOString(),
    schemaVersion: Number.isInteger(dbVersion) && dbVersion > 0 ? dbVersion : currentSchemaVersion(),
    recordCounts,
    db: {
      path: 'data/huby.snapshot.db',
      size: dbBytes.length,
      sha256: sha256(dbBytes),
    },
    workspace: {
      path: 'data/workspace.json',
      size: workspaceBytes.length,
      sha256: sha256(workspaceBytes),
    },
    files: filesMeta,
    note: normalizedNote,
  })

  const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2), 'utf8')
  zipEntries['manifest.json'] = new Uint8Array(manifestBytes)

  const zipBuffer = Buffer.from(zipSync(zipEntries))
  const finalPath = join(paths.archivesDir, fileName)
  writeFileAtomically(finalPath, zipBuffer)

  return {
    id: fileName,
    manifest,
    size: zipBuffer.length,
  }
}

export function listBackups({ dbPath } = {}) {
  const paths = getDataPaths({ dbPath })
  if (!existsSync(paths.archivesDir)) return []

  const files = readdirSync(paths.archivesDir).filter((name) => name.endsWith('.zip'))
  const items = []

  for (const fileName of files) {
    const fullPath = join(paths.archivesDir, fileName)
    const stat = statSync(fullPath)
    try {
      const zipBuf = readFileSync(fullPath)
      const extracted = unzipSync(new Uint8Array(zipBuf), {
        filter: (file) => file.name === 'manifest.json',
      })
      if (!extracted['manifest.json']) {
        throw new Error('Missing manifest.json')
      }
      const manifest = JSON.parse(Buffer.from(extracted['manifest.json']).toString('utf8'))
      items.push({
        id: fileName,
        size: stat.size,
        createdAt: manifest.createdAt,
        schemaVersion: manifest.schemaVersion,
        recordCounts: manifest.recordCounts,
        note: manifest.note ?? null,
      })
    } catch {
      items.push({
        id: fileName,
        size: stat.size,
        createdAt: stat.mtime.toISOString(),
        corrupt: true,
      })
    }
  }

  return items.sort((a, b) => {
    const cmp = String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    if (cmp !== 0) return cmp
    return b.id.localeCompare(a.id)
  })
}

export function getBackupPath(id, { dbPath, mustExist = true } = {}) {
  if (typeof id !== 'string' || !BACKUP_ID_REGEX.test(id)) {
    throw new ApiError(400, 'Invalid backup identifier.')
  }
  const paths = getDataPaths({ dbPath })
  const fullPath = join(paths.archivesDir, id)
  if (mustExist && !existsSync(fullPath)) {
    throw new ApiError(404, `Backup '${id}' was not found.`)
  }
  return fullPath
}

export function deleteBackup(id, { dbPath } = {}) {
  const fullPath = getBackupPath(id, { dbPath, mustExist: true })
  rmSync(fullPath, { force: true })
  return true
}
