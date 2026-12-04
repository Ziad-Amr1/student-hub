import { randomUUID } from 'node:crypto'
import {
  copyFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, extname, join, basename } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { unzipSync } from 'fflate'
import { closeDatabase, getDatabase, initDatabase } from '../db/init.js'
import { runMigrations } from '../db/migrations.js'
import { MIGRATIONS, TABLES } from '../db/schema.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureDirs, getDataPaths } from './backupPaths.js'
import { clearJournal, readJournal, writeJournal } from './journal.js'
import { BACKUP_FORMAT_VERSION, currentSchemaVersion, sha256 } from './manifest.js'
import { setMaintenance } from '../middleware/maintenance.js'

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024
const MAX_ENTRIES = 10000
const MAX_UNCOMPRESSED_BYTES = 500 * 1024 * 1024
const RATIO_THRESHOLD_BYTES = 1024 * 1024
const MAX_COMPRESSION_RATIO = 100
const STAGING_TTL_MS = 60 * 60 * 1000
const SAFE_SEGMENT_RE = /^[\w.\- ]{1,128}$/
const ALLOWED_ROOT_FILES = new Set(['manifest.json', 'data/huby.snapshot.db', 'data/workspace.json'])

const stagedOps = new Map()

export class SimulatedCrash extends Error {
  constructor(step) {
    super(`Simulated crash after step: ${step}`)
    this.name = 'SimulatedCrash'
    this.step = step
  }
}

const SLEEP_BUF = new Int32Array(new SharedArrayBuffer(4))
function syncSleep(ms) {
  Atomics.wait(SLEEP_BUF, 0, 0, ms)
}

function retryRename(src, dest, maxTries = 5) {
  let lastErr
  for (let i = 0; i < maxTries; i += 1) {
    try {
      renameSync(src, dest)
      return
    } catch (err) {
      lastErr = err
      if ((err.code === 'EBUSY' || err.code === 'EPERM') && i < maxTries - 1) {
        syncSleep(50)
        continue
      }
      throw err
    }
  }
  throw lastErr
}

function validateZipEntryName(name) {
  if (!name || typeof name !== 'string') {
    throw new ApiError(400, 'Archive contains an empty entry name.')
  }
  if (name.includes('\\') || name.includes(':') || name.includes('\0') || name.startsWith('/') || name.endsWith('/')) {
    throw new ApiError(400, `Unsafe or disallowed archive entry path: '${name}'.`)
  }
  const segments = name.split('/')
  if (segments.some((seg) => !seg || seg === '.' || seg === '..')) {
    throw new ApiError(400, `Path traversal detected in archive entry: '${name}'.`)
  }
  if (ALLOWED_ROOT_FILES.has(name)) {
    return
  }
  if (segments[0] === 'files' && segments.length >= 2) {
    for (let i = 1; i < segments.length; i += 1) {
      const seg = segments[i]
      if (!SAFE_SEGMENT_RE.test(seg) || seg.startsWith('.')) {
        throw new ApiError(400, `Invalid file segment in archive path: '${name}'.`)
      }
    }
    return
  }
  throw new ApiError(400, `Disallowed archive entry path: '${name}'.`)
}

function cleanupExpiredStaging(recoveryDir) {
  if (!existsSync(recoveryDir)) return
  const now = Date.now()
  for (const name of readdirSync(recoveryDir)) {
    if (!name.startsWith('staging_')) continue
    const full = join(recoveryDir, name)
    try {
      const st = statSync(full)
      if (now - st.mtimeMs > STAGING_TTL_MS) {
        rmSync(full, { recursive: true, force: true })
        const opId = name.slice('staging_'.length)
        stagedOps.delete(opId)
      }
    } catch {
      // ignore cleanup failures
    }
  }
}

function copyDirRecursive(src, dest) {
  if (!existsSync(src)) return
  mkdirSync(dest, { recursive: true })
  cpSync(src, dest, { recursive: true })
}

function collectStagedFiles(rootDir, currentDir = rootDir, acc = []) {
  if (!existsSync(currentDir)) return acc
  for (const entry of readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = join(currentDir, entry.name)
    const stat = lstatSync(fullPath)
    if (stat.isSymbolicLink()) continue
    if (stat.isDirectory()) {
      collectStagedFiles(rootDir, fullPath, acc)
    } else if (stat.isFile()) {
      const parts = fullPath
        .slice(rootDir.length + 1)
        .split(/[/\\]/)
      acc.push({ fullPath, relSegments: parts })
    }
  }
  return acc
}

function pickCollisionSafeTarget(filesDir, relSegments) {
  const initialTarget = join(filesDir, ...relSegments)
  if (!existsSync(initialTarget)) return { targetPath: initialTarget, alreadySameHash: false }

  const parent = dirname(initialTarget)
  const ext = extname(initialTarget)
  const stem = ext ? basename(initialTarget, ext) : basename(initialTarget)
  let counter = 1
  while (true) {
    const candidate = join(parent, `${stem} (${counter})${ext}`)
    if (!existsSync(candidate)) {
      return { targetPath: candidate, alreadySameHash: false }
    }
    counter += 1
  }
}

export function validateArchive(buffer, { dbPath } = {}) {
  const bytes = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || [])
  if (bytes.length === 0) {
    throw new ApiError(400, 'Backup archive is empty.')
  }
  if (bytes.length > MAX_UPLOAD_BYTES) {
    throw new ApiError(400, 'Backup archive exceeds the 100 MB limit.')
  }

  let entryCount = 0
  let totalOriginalSize = 0
  const declaredSizes = new Map()

  let entries
  try {
    entries = unzipSync(new Uint8Array(bytes), {
      filter: (file) => {
        entryCount += 1
        if (entryCount > MAX_ENTRIES) {
          throw new ApiError(400, 'Archive exceeds maximum allowed entry count.')
        }
        validateZipEntryName(file.name)

        const orig = Number(file.originalSize) || 0
        const comp = Number(file.size) || 0
        totalOriginalSize += orig
        if (totalOriginalSize > MAX_UNCOMPRESSED_BYTES) {
          throw new ApiError(400, 'Archive uncompressed size exceeds 500 MB limit.')
        }
        if (orig > RATIO_THRESHOLD_BYTES && (comp === 0 || orig / comp > MAX_COMPRESSION_RATIO)) {
          throw new ApiError(400, 'Archive rejected due to suspicious compression ratio.')
        }
        declaredSizes.set(file.name, orig)
        return true
      },
    })
  } catch (err) {
    if (err instanceof ApiError) throw err
    throw new ApiError(400, 'Invalid or corrupted ZIP backup archive.')
  }

  for (const [name, content] of Object.entries(entries)) {
    const declared = declaredSizes.get(name)
    if (declared !== content.length) {
      throw new ApiError(400, `Archive entry size mismatch for '${name}'.`)
    }
  }

  for (const reqName of ALLOWED_ROOT_FILES) {
    if (!entries[reqName]) {
      throw new ApiError(400, `Backup archive is missing required entry '${reqName}'.`)
    }
  }

  let manifest
  try {
    manifest = JSON.parse(Buffer.from(entries['manifest.json']).toString('utf8'))
  } catch {
    throw new ApiError(400, 'Backup manifest.json is not valid JSON.')
  }

  if (
    !manifest ||
    typeof manifest !== 'object' ||
    manifest.appName !== 'huby' ||
    manifest.backupFormatVersion !== BACKUP_FORMAT_VERSION ||
    !manifest.backupId ||
    !manifest.createdAt ||
    !Number.isInteger(manifest.schemaVersion) ||
    manifest.schemaVersion < 1 ||
    !manifest.db ||
    !manifest.workspace ||
    !Array.isArray(manifest.files)
  ) {
    throw new ApiError(400, 'Backup manifest metadata is invalid or unsupported.')
  }

  if (manifest.schemaVersion > currentSchemaVersion()) {
    throw new ApiError(400, 'Backup was created by a newer Huby version.')
  }

  const dbBuf = Buffer.from(entries['data/huby.snapshot.db'])
  if (dbBuf.length !== manifest.db.size || sha256(dbBuf) !== manifest.db.sha256) {
    throw new ApiError(400, 'Database snapshot integrity check failed (checksum or size mismatch).')
  }

  const wsBuf = Buffer.from(entries['data/workspace.json'])
  if (wsBuf.length !== manifest.workspace.size || sha256(wsBuf) !== manifest.workspace.sha256) {
    throw new ApiError(400, 'Workspace JSON integrity check failed (checksum or size mismatch).')
  }

  try {
    JSON.parse(wsBuf.toString('utf8'))
  } catch {
    throw new ApiError(400, 'Backup data/workspace.json is not valid JSON.')
  }

  const zipFileNames = new Set(Object.keys(entries).filter((k) => k.startsWith('files/')))
  const manifestFileNames = new Set()
  for (const fileMeta of manifest.files) {
    if (!fileMeta || typeof fileMeta.path !== 'string' || !fileMeta.path.startsWith('files/')) {
      throw new ApiError(400, 'Backup manifest contains an invalid file reference.')
    }
    if (!zipFileNames.has(fileMeta.path)) {
      throw new ApiError(400, `Manifest file missing from archive: '${fileMeta.path}'.`)
    }
    const fBuf = Buffer.from(entries[fileMeta.path])
    if (fBuf.length !== fileMeta.size || sha256(fBuf) !== fileMeta.sha256) {
      throw new ApiError(400, `File integrity check failed for '${fileMeta.path}'.`)
    }
    manifestFileNames.add(fileMeta.path)
  }

  for (const zipName of zipFileNames) {
    if (!manifestFileNames.has(zipName)) {
      throw new ApiError(400, `Archive contains unlisted file '${zipName}'.`)
    }
  }

  const paths = ensureDirs({ dbPath })
  cleanupExpiredStaging(paths.recoveryDir)

  const opId = randomUUID()
  const stagingDir = join(paths.recoveryDir, `staging_${opId}`)
  mkdirSync(stagingDir, { recursive: true })

  try {
    const dryrunDbPath = join(stagingDir, 'dryrun.db')
    writeFileSync(dryrunDbPath, dbBuf)
    writeFileSync(join(stagingDir, 'manifest.json'), JSON.stringify(manifest, null, 2))

    for (const filePath of manifestFileNames) {
      const relParts = filePath.split('/')
      const destPath = join(stagingDir, ...relParts)
      mkdirSync(dirname(destPath), { recursive: true })
      writeFileSync(destPath, Buffer.from(entries[filePath]))
    }

    const previewTables = {}
    const liveDb = getDatabase()
    const stageDb = new DatabaseSync(dryrunDbPath)

    try {
      const check = stageDb.prepare('PRAGMA integrity_check').get()
      if (check?.integrity_check !== 'ok') {
        throw new ApiError(400, 'Backup SQLite snapshot failed integrity check.')
      }

      runMigrations(stageDb, MIGRATIONS)

      const stageTables = new Set(
        stageDb
          .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
          .all()
          .map((r) => r.name)
      )

      for (const table of TABLES) {
        if (!stageTables.has(table)) {
          previewTables[table] = { incoming: 0, conflicts: 0, new: 0 }
          continue
        }

        const incomingRows = stageDb.prepare(`SELECT "id" FROM "${table}"`).all()
        const incomingCount = incomingRows.length

        const liveIds = new Set(
          liveDb
            .prepare(`SELECT "id" FROM "${table}"`)
            .all()
            .map((r) => r.id)
        )
        let conflicts = 0
        for (const row of incomingRows) {
          if (liveIds.has(row.id)) conflicts += 1
        }
        previewTables[table] = {
          incoming: incomingCount,
          conflicts,
          new: incomingCount - conflicts,
        }
      }
    } catch (err) {
      if (err instanceof ApiError) throw err
      throw new ApiError(400, `Backup database validation failed: ${err.message}`)
    } finally {
      stageDb.close()
    }

    const preview = {
      tables: previewTables,
      files: manifestFileNames.size,
    }

    writeFileSync(join(stagingDir, 'preview.json'), JSON.stringify(preview, null, 2))

    stagedOps.set(opId, {
      opId,
      dbPath: paths.dbPath,
      stagingDir,
      manifest,
      preview,
      createdAt: Date.now(),
    })

    return { opId, manifest, preview }
  } catch (err) {
    rmSync(stagingDir, { recursive: true, force: true })
    stagedOps.delete(opId)
    throw err
  }
}

function resolveStagedOp(opId, { dbPath } = {}) {
  const inMem = stagedOps.get(opId)
  if (inMem && existsSync(inMem.stagingDir)) return inMem

  const paths = getDataPaths({ dbPath })
  const stagingDir = join(paths.recoveryDir, `staging_${opId}`)
  if (!existsSync(stagingDir)) return null

  const manifest = JSON.parse(readFileSync(join(stagingDir, 'manifest.json'), 'utf8'))
  const preview = JSON.parse(readFileSync(join(stagingDir, 'preview.json'), 'utf8'))
  const op = { opId, dbPath: paths.dbPath, stagingDir, manifest, preview, createdAt: Date.now() }
  stagedOps.set(opId, op)
  return op
}

export function cancelRestore(opId, { dbPath } = {}) {
  const op = resolveStagedOp(opId, { dbPath })
  if (!op) {
    throw new ApiError(404, 'Staged restore operation was not found.')
  }
  rmSync(op.stagingDir, { recursive: true, force: true })
  stagedOps.delete(opId)
  return true
}

function getColumnNames(db, schema, table) {
  return db
    .prepare(`PRAGMA ${schema}.table_info("${table}")`)
    .all()
    .map((col) => col.name)
}

export function applyRestore(opId, { mode = 'merge', conflict = 'skip', dbPath, _crashAfter } = {}) {
  if (!['merge', 'replace'].includes(mode)) {
    throw new ApiError(400, "'mode' must be 'merge' or 'replace'.")
  }
  if (!['skip', 'overwrite'].includes(conflict)) {
    throw new ApiError(400, "'conflict' must be 'skip' or 'overwrite'.")
  }

  const staged = resolveStagedOp(opId, { dbPath })
  if (!staged) {
    throw new ApiError(404, 'Staged restore operation was not found or expired.')
  }

  const resolvedDbPath = dbPath || staged.dbPath
  const paths = ensureDirs({ dbPath: resolvedDbPath })
  const preRestoreDir = join(paths.recoveryDir, `pre_restore_${opId}`)
  mkdirSync(preRestoreDir, { recursive: true })

  const liveDb = getDatabase()
  const preDbPath = join(preRestoreDir, 'huby.db')
  liveDb.exec(`VACUUM INTO '${preDbPath.replace(/'/g, "''")}'`)
  if (existsSync(paths.filesDir)) {
    copyDirRecursive(paths.filesDir, join(preRestoreDir, 'files'))
  }

  const journal = {
    opId,
    mode,
    phase: 'prepared',
    createdAt: new Date().toISOString(),
    addedFiles: [],
    steps: [],
  }
  writeJournal(paths.recoveryDir, journal)

  if (_crashAfter === 'prepared') {
    throw new SimulatedCrash('prepared')
  }

  if (mode === 'merge') {
    const stagedFilesDir = join(staged.stagingDir, 'files')
    const incomingFiles = collectStagedFiles(stagedFilesDir)
    const dryrunDbPath = join(staged.stagingDir, 'dryrun.db')

    let attached = false
    let inTx = false
    const counts = {}

    try {
      for (const file of incomingFiles) {
        const defaultTarget = join(paths.filesDir, ...file.relSegments)
        const incomingBuf = readFileSync(file.fullPath)
        let targetPath = defaultTarget

        if (existsSync(defaultTarget)) {
          const existingHash = sha256(readFileSync(defaultTarget))
          if (existingHash === sha256(incomingBuf)) {
            continue
          }
          targetPath = pickCollisionSafeTarget(paths.filesDir, file.relSegments).targetPath
        }

        journal.addedFiles.push(targetPath)
        writeJournal(paths.recoveryDir, journal)
        mkdirSync(dirname(targetPath), { recursive: true })
        copyFileSync(file.fullPath, targetPath)
      }

      liveDb.exec(`ATTACH DATABASE '${dryrunDbPath.replace(/'/g, "''")}' AS incoming`)
      attached = true
      liveDb.exec('BEGIN IMMEDIATE')
      inTx = true

      const conflictAction = conflict === 'overwrite' ? 'REPLACE' : 'IGNORE'

      for (const table of TABLES) {
        // App preferences are intentionally preserved during Merge so UI locale/theme never flips mid-merge.
        if (table === 'app_settings') continue

        const mainCols = getColumnNames(liveDb, 'main', table)
        const incomingCols = new Set(getColumnNames(liveDb, 'incoming', table))
        const sharedCols = mainCols.filter((c) => incomingCols.has(c))
        if (sharedCols.length === 0) continue

        const quotedCols = sharedCols.map((c) => `"${c}"`).join(', ')
        const stmt = liveDb.prepare(
          `INSERT OR ${conflictAction} INTO main."${table}" (${quotedCols})
           SELECT ${quotedCols} FROM incoming."${table}"`
        )
        const info = stmt.run()
        counts[table] = info.changes
      }

      liveDb.exec('COMMIT')
      inTx = false
      liveDb.exec('DETACH DATABASE incoming')
      attached = false

      clearJournal(paths.recoveryDir)
      rmSync(staged.stagingDir, { recursive: true, force: true })
      stagedOps.delete(opId)

      return { opId, mode: 'merge', conflict, counts }
    } catch (err) {
      if (inTx) {
        try {
          liveDb.exec('ROLLBACK')
        } catch {
          // ignore
        }
      }
      if (attached) {
        try {
          liveDb.exec('DETACH DATABASE incoming')
        } catch {
          // ignore
        }
      }
      for (const added of journal.addedFiles) {
        rmSync(added, { force: true })
      }
      clearJournal(paths.recoveryDir)
      throw err
    }
  }

  // --- Replace Mode (Atomic Swap with Write-Lock & Rollback) ----------------
  setMaintenance(true)
  journal.phase = 'swapping'
  journal.steps = []
  writeJournal(paths.recoveryDir, journal)

  if (_crashAfter === 'journal_written') {
    setMaintenance(false)
    throw new SimulatedCrash('journal_written')
  }

  const recordStep = (name, status) => {
    const existing = journal.steps.find((s) => s.name === name)
    if (existing) {
      existing.status = status
    } else {
      journal.steps.push({ name, status })
    }
    writeJournal(paths.recoveryDir, journal)
  }

  const removeWalSidecars = (baseDbPath) => {
    rmSync(`${baseDbPath}-wal`, { force: true })
    rmSync(`${baseDbPath}-shm`, { force: true })
  }

  liveDb.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  closeDatabase()

  try {
    // Step 1: move_old_db
    recordStep('move_old_db', 'started')
    if (existsSync(paths.dbPath)) {
      retryRename(paths.dbPath, join(preRestoreDir, 'old_huby.db'))
    }
    if (existsSync(`${paths.dbPath}-wal`)) {
      retryRename(`${paths.dbPath}-wal`, join(preRestoreDir, 'old_huby.db-wal'))
    }
    if (existsSync(`${paths.dbPath}-shm`)) {
      retryRename(`${paths.dbPath}-shm`, join(preRestoreDir, 'old_huby.db-shm'))
    }
    recordStep('move_old_db', 'done')
    if (_crashAfter === 'move_old_db') throw new SimulatedCrash('move_old_db')

    // Step 2: move_old_files
    recordStep('move_old_files', 'started')
    if (existsSync(paths.filesDir)) {
      retryRename(paths.filesDir, join(preRestoreDir, 'old_files'))
    }
    recordStep('move_old_files', 'done')
    if (_crashAfter === 'move_old_files') throw new SimulatedCrash('move_old_files')

    // Step 3: move_new_db
    recordStep('move_new_db', 'started')
    retryRename(join(staged.stagingDir, 'dryrun.db'), paths.dbPath)
    recordStep('move_new_db', 'done')
    if (_crashAfter === 'move_new_db') throw new SimulatedCrash('move_new_db')

    // Step 4: move_new_files
    recordStep('move_new_files', 'started')
    const stagedFiles = join(staged.stagingDir, 'files')
    if (existsSync(stagedFiles)) {
      retryRename(stagedFiles, paths.filesDir)
    } else {
      mkdirSync(paths.filesDir, { recursive: true })
    }
    recordStep('move_new_files', 'done')
    if (_crashAfter === 'move_new_files') throw new SimulatedCrash('move_new_files')

    // Step 5: reopen + quick_check + count check
    recordStep('reopen', 'started')
    const reopened = initDatabase({ path: paths.dbPath })
    const quick = reopened.prepare('PRAGMA quick_check').get()
    if (quick?.quick_check !== 'ok') {
      throw new Error('Restored database failed PRAGMA quick_check.')
    }

    const counts = {}
    for (const table of TABLES) {
      const actual = reopened.prepare(`SELECT COUNT(*) AS c FROM "${table}"`).get().c
      const expected = staged.preview.tables[table]?.incoming ?? 0
      if (actual !== expected) {
        throw new Error(`Restored row count mismatch for '${table}': expected ${expected}, got ${actual}.`)
      }
      counts[table] = actual
    }
    recordStep('reopen', 'done')
    if (_crashAfter === 'reopen') throw new SimulatedCrash('reopen')

    journal.phase = 'committed'
    writeJournal(paths.recoveryDir, journal)
    clearJournal(paths.recoveryDir)
    rmSync(staged.stagingDir, { recursive: true, force: true })
    stagedOps.delete(opId)
    setMaintenance(false)

    return { opId, mode: 'replace', counts }
  } catch (err) {
    if (err instanceof SimulatedCrash) {
      setMaintenance(false)
      throw err
    }

    // In-process rollback
    closeDatabase()

    const stepDoneOrStarted = (name) => journal.steps.some((s) => s.name === name)
    if (stepDoneOrStarted('move_new_db') && existsSync(paths.dbPath)) {
      try {
        retryRename(paths.dbPath, join(preRestoreDir, 'failed_huby.db'))
      } catch {
        // ignore
      }
    }
    removeWalSidecars(paths.dbPath)

    if (stepDoneOrStarted('move_new_files') && existsSync(paths.filesDir)) {
      try {
        retryRename(paths.filesDir, join(preRestoreDir, 'failed_files'))
      } catch {
        // ignore
      }
    }

    const oldDb = join(preRestoreDir, 'old_huby.db')
    if (existsSync(oldDb) && !existsSync(paths.dbPath)) {
      retryRename(oldDb, paths.dbPath)
    }
    const oldFiles = join(preRestoreDir, 'old_files')
    if (existsSync(oldFiles) && !existsSync(paths.filesDir)) {
      retryRename(oldFiles, paths.filesDir)
    }

    initDatabase({ path: paths.dbPath })
    clearJournal(paths.recoveryDir)
    setMaintenance(false)
    throw err
  }
}

function recordRecoveryMeta(dbPath, notice) {
  try {
    const db = new DatabaseSync(dbPath)
    try {
      const hasAppMeta = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'app_meta'")
        .get()
      if (hasAppMeta) {
        db.prepare('INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)').run(
          'last_restore_recovery',
          JSON.stringify(notice)
        )
      }
    } finally {
      db.close()
    }
  } catch {
    // non-fatal if DB metadata cannot be written
  }
}

export function recoverPendingOperations({ dbPath } = {}) {
  const paths = getDataPaths({ dbPath })
  const journal = readJournal(paths.recoveryDir)
  if (!journal) return null

  const stagingDir = join(paths.recoveryDir, `staging_${journal.opId}`)
  const preRestoreDir = join(paths.recoveryDir, `pre_restore_${journal.opId}`)

  if (journal.phase === 'committed') {
    rmSync(stagingDir, { recursive: true, force: true })
    clearJournal(paths.recoveryDir)
    return null
  }

  if (journal.phase === 'prepared') {
    for (const added of journal.addedFiles || []) {
      rmSync(added, { force: true })
    }
    rmSync(stagingDir, { recursive: true, force: true })
    clearJournal(paths.recoveryDir)
    console.log(`[huby] Recovered interrupted restore ${journal.opId}: rolled back`)
    return { opId: journal.opId, outcome: 'rolled back' }
  }

  if (journal.phase === 'swapping') {
    const newFilesStep = (journal.steps || []).find((s) => s.name === 'move_new_files')
    const canCommit =
      newFilesStep?.status === 'done' && existsSync(preRestoreDir) && existsSync(paths.dbPath)

    if (canCommit) {
      let ok = false
      try {
        const probeDb = new DatabaseSync(paths.dbPath)
        try {
          ok = probeDb.prepare('PRAGMA quick_check').get()?.quick_check === 'ok'
        } finally {
          probeDb.close()
        }
      } catch {
        ok = false
      }

      if (ok) {
        rmSync(stagingDir, { recursive: true, force: true })
        clearJournal(paths.recoveryDir)
        const notice = { opId: journal.opId, outcome: 'completed', recoveredAt: new Date().toISOString() }
        recordRecoveryMeta(paths.dbPath, notice)
        console.log(`[huby] Recovered interrupted restore ${journal.opId}: completed`)
        return notice
      }
    }

    // Roll back interrupted swap consistently
    const oldDb = join(preRestoreDir, 'old_huby.db')
    const oldFiles = join(preRestoreDir, 'old_files')
    const newFilesStarted = (journal.steps || []).some((s) => s.name === 'move_new_files')

    if (existsSync(oldDb) && existsSync(paths.dbPath)) {
      retryRename(paths.dbPath, join(preRestoreDir, 'failed_huby.db'))
    }
    rmSync(`${paths.dbPath}-wal`, { force: true })
    rmSync(`${paths.dbPath}-shm`, { force: true })

    if (existsSync(oldDb) && !existsSync(paths.dbPath)) {
      retryRename(oldDb, paths.dbPath)
    }

    if ((existsSync(oldFiles) || newFilesStarted) && existsSync(paths.filesDir)) {
      retryRename(paths.filesDir, join(preRestoreDir, 'failed_files'))
    }
    if (existsSync(oldFiles) && !existsSync(paths.filesDir)) {
      retryRename(oldFiles, paths.filesDir)
    }

    rmSync(stagingDir, { recursive: true, force: true })
    clearJournal(paths.recoveryDir)
    const notice = { opId: journal.opId, outcome: 'rolled back', recoveredAt: new Date().toISOString() }
    recordRecoveryMeta(paths.dbPath, notice)
    console.log(`[huby] Recovered interrupted restore ${journal.opId}: rolled back`)
    return notice
  }

  return null
}
