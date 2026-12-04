import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { unzipSync, zipSync } from 'fflate'
import app from '../src/app.js'
import { closeDatabase, getDatabase, initDatabase } from '../src/db/init.js'
import { MIGRATIONS } from '../src/db/schema.js'
import { getDataPaths } from '../src/backup/backupPaths.js'
import { createBackup } from '../src/backup/createBackup.js'
import { readJournal } from '../src/backup/journal.js'
import { sha256, currentSchemaVersion } from '../src/backup/manifest.js'
import { applyRestore, recoverPendingOperations, SimulatedCrash, validateArchive } from '../src/backup/restore.js'
import { setMaintenance } from '../src/middleware/maintenance.js'
import * as Task from '../src/models/Task.js'
import * as Note from '../src/models/Note.js'
import * as ScheduleClass from '../src/models/ScheduleClass.js'
import * as Settings from '../src/models/Settings.js'

let dir
let dbPath

beforeEach(() => {
  setMaintenance(false)
  dir = mkdtempSync(join(tmpdir(), 'huby-restore-'))
  dbPath = join(dir, 'test.db')
  initDatabase({ path: dbPath })
})

afterEach(() => {
  setMaintenance(false)
  closeDatabase()
  rmSync(dir, { recursive: true, force: true })
})

function buildTamperedZip(baseZipBuf, mutator) {
  const entries = unzipSync(new Uint8Array(baseZipBuf))
  const nextEntries = mutator(entries)
  return Buffer.from(zipSync(nextEntries))
}

test('Replace round trip restores exact DB rows, attached files, and keeps live Store/API working afterwards', async () => {
  const { filesDir, archivesDir } = getDataPaths({ dbPath })
  mkdirSync(join(filesDir, 'audio'), { recursive: true })
  writeFileSync(join(filesDir, 'readme.txt'), 'original file')
  writeFileSync(join(filesDir, 'audio', 'voice.webm'), Buffer.from([9, 8, 7, 6]))

  Task.create({ id: 't-1', title: 'Backup Task', priority: 'high' })
  Note.create({ id: 'n-1', title: 'Backup Note', content: 'Keep content', tags: ['v1'] })
  ScheduleClass.create({ id: 'c-1', title: 'DB Systems', day: 'monday', startTime: '09:00', endTime: '10:30' })

  const backup = createBackup({ dbPath, note: 'Clean snapshot' })
  const zipBuf = readFileSync(join(archivesDir, backup.id))

  // Mutate live DB & files significantly
  Task.create({ id: 't-extra', title: 'Ephemeral Task' })
  Task.update('t-1', { title: 'Mutated Title' })
  rmSync(join(filesDir, 'readme.txt'))
  writeFileSync(join(filesDir, 'extra.txt'), 'should disappear on replace')

  const staged = validateArchive(zipBuf, { dbPath })
  assert.equal(staged.preview.tables.tasks.incoming, 1)
  assert.equal(staged.preview.files, 2)

  const applied = applyRestore(staged.opId, { mode: 'replace', dbPath })
  assert.equal(applied.mode, 'replace')
  assert.equal(applied.counts.tasks, 1)

  // Verify DB and files match backup
  const tasks = Task.findAll()
  assert.equal(tasks.length, 1)
  assert.equal(tasks[0].title, 'Backup Task')
  assert.equal(Note.findAll().length, 1)
  assert.equal(ScheduleClass.findAll().length, 1)
  assert.equal(readFileSync(join(filesDir, 'readme.txt'), 'utf8'), 'original file')
  assert.equal(existsSync(join(filesDir, 'extra.txt')), false)

  // Verify HTTP API works cleanly on reopened DB without cached-handle issues
  const server = createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const port = server.address().port
    const res = await fetch(`http://127.0.0.1:${port}/api/tasks`, { headers: { Connection: 'close' } })
    const json = await res.json()
    assert.equal(res.status, 200)
    assert.equal(json.data.length, 1)
    assert.equal(json.data[0].title, 'Backup Task')
  } finally {
    server.closeAllConnections?.()
    await new Promise((resolve) => server.close(resolve))
  }
})

test('Merge handles skip vs overwrite conflicts, collision-safe files, no duplicates, and preserves app_settings', () => {
  const { filesDir, archivesDir } = getDataPaths({ dbPath })
  mkdirSync(filesDir, { recursive: true })
  writeFileSync(join(filesDir, 'doc.txt'), 'from backup v1')

  Task.create({ id: 'shared-task', title: 'Backup Shared Title', priority: 'medium' })
  Task.create({ id: 'backup-only-task', title: 'Backup Only Task', priority: 'high' })
  Settings.upsert({ language: 'en', theme: 'light' })

  const backup = createBackup({ dbPath })
  const zipBuf = readFileSync(join(archivesDir, backup.id))

  // Change live DB & file to conflict with backup
  Task.update('shared-task', { title: 'Live Conflicting Title' })
  Task.remove('backup-only-task')
  Task.create({ id: 'live-only-task', title: 'Live Only Task' })
  Settings.upsert({ language: 'ar', theme: 'dark' })
  writeFileSync(join(filesDir, 'doc.txt'), 'live edited bytes')

  // 1. Merge with conflict = 'skip'
  const stagedSkip = validateArchive(zipBuf, { dbPath })
  assert.equal(stagedSkip.preview.tables.tasks.incoming, 2)
  assert.equal(stagedSkip.preview.tables.tasks.conflicts, 1)
  assert.equal(stagedSkip.preview.tables.tasks.new, 1)

  applyRestore(stagedSkip.opId, { mode: 'merge', conflict: 'skip', dbPath })

  assert.equal(Task.findById('shared-task').title, 'Live Conflicting Title', 'skip keeps live row')
  assert.equal(Task.findById('backup-only-task').title, 'Backup Only Task', 'new row added')
  assert.equal(Task.findById('live-only-task').title, 'Live Only Task', 'existing untouched')
  assert.equal(Task.findAll().length, 3, 'no duplicates')
  assert.equal(Settings.get().language, 'ar', 'app_settings preserved in merge')
  assert.equal(Settings.get().theme, 'dark')
  assert.equal(readFileSync(join(filesDir, 'doc.txt'), 'utf8'), 'live edited bytes')
  assert.equal(readFileSync(join(filesDir, 'doc (1).txt'), 'utf8'), 'from backup v1')

  // 2. Merge with conflict = 'overwrite'
  const stagedOverwrite = validateArchive(zipBuf, { dbPath })
  applyRestore(stagedOverwrite.opId, { mode: 'merge', conflict: 'overwrite', dbPath })

  assert.equal(Task.findById('shared-task').title, 'Backup Shared Title', 'overwrite updates conflict row')
  assert.equal(Settings.get().language, 'ar', 'app_settings still preserved even with overwrite')
})

test('rejects malicious, tampered, oversized, ratio-bomb, and newer-schema archives cleanly with 400 and no leftover staging', () => {
  Task.create({ id: 'live-safe', title: 'Untouched Row' })
  const { archivesDir, recoveryDir } = getDataPaths({ dbPath })
  const validBackup = createBackup({ dbPath })
  const validZip = readFileSync(join(archivesDir, validBackup.id))

  // 1. Zip-slip & disallowed paths (including direct raw ZIP names and literal ../)
  for (const badName of ['../evil.txt', '/abs.txt', 'C:/x.txt', 'files/..\\x.txt', 'arbitrary/foo.txt']) {
    const rawZip = zipSync({ [badName]: new Uint8Array([1, 2, 3]) })
    assert.throws(() => validateArchive(Buffer.from(rawZip), { dbPath }), { statusCode: 400 })
  }

  // 2. Hash mismatch (tamper workspace.json)
  const tamperedWs = buildTamperedZip(validZip, (entries) => ({
    ...entries,
    'data/workspace.json': new Uint8Array(Buffer.from('{"tasks":[]}')),
  }))
  assert.throws(() => validateArchive(tamperedWs, { dbPath }), { statusCode: 400 })

  // 3. Missing manifest.json
  const missingManifest = buildTamperedZip(validZip, (entries) => {
    const copy = { ...entries }
    delete copy['manifest.json']
    return copy
  })
  assert.throws(() => validateArchive(missingManifest, { dbPath }), { statusCode: 400 })

  // 4. Newer schemaVersion
  const newerSchema = buildTamperedZip(validZip, (entries) => {
    const m = JSON.parse(Buffer.from(entries['manifest.json']).toString('utf8'))
    m.schemaVersion = currentSchemaVersion() + 5
    return {
      ...entries,
      'manifest.json': new Uint8Array(Buffer.from(JSON.stringify(m))),
    }
  })
  assert.throws(() => validateArchive(newerSchema, { dbPath }), { statusCode: 400 })

  // 5. Ratio bomb (2 MB of zeros compresses > 1000:1)
  const zeros = new Uint8Array(2 * 1024 * 1024)
  const bombZip = zipSync({ 'files/bomb.bin': zeros }, { level: 9 })
  assert.throws(() => validateArchive(Buffer.from(bombZip), { dbPath }), /compression ratio/)

  // 6. Oversized declared uncompressed total (> 500 MB) — craft header originalSize on a tiny stored/deflated zip
  // Edit the Central Directory + Local Header uncompressed size of a 1-entry zip to 600 MB
  const smallZip = Buffer.from(zipSync({ 'files/small.bin': new Uint8Array([1, 2, 3, 4]) }))
  const patched = Buffer.from(smallZip)
  // Local file header offset 22..25 = uncompressed size (little endian uint32)
  patched.writeUInt32LE(600 * 1024 * 1024, 22)
  // Find Central Directory header PK\x01\x02
  const cdOffset = patched.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]))
  assert.ok(cdOffset > 0)
  patched.writeUInt32LE(600 * 1024 * 1024, cdOffset + 24)
  assert.throws(() => validateArchive(patched, { dbPath }), /500 MB limit/)

  // Verify live data untouched and zero staging dirs left
  assert.equal(Task.findAll().length, 1)
  assert.equal(Task.findById('live-safe').title, 'Untouched Row')
  const leftoverStaging = readdirSync(recoveryDir).filter((n) => n.startsWith('staging_'))
  assert.equal(leftoverStaging.length, 0)
})

test('forward-migrates an older v8 backup inside staging dry-run and restores into v9', () => {
  closeDatabase()
  const v8Dir = mkdtempSync(join(tmpdir(), 'huby-v8-src-'))
  try {
    const v8DbPath = join(v8Dir, 'v8.db')
    initDatabase({ path: v8DbPath, migrations: MIGRATIONS.filter((m) => m.id <= 8) })
    Task.create({ id: 'from-v8', title: 'V8 Task' })
    const { archivesDir: v8Archives } = getDataPaths({ dbPath: v8DbPath })
    const v8Backup = createBackup({ dbPath: v8DbPath })
    const v8ZipBuf = readFileSync(join(v8Archives, v8Backup.id))
    closeDatabase()

    // Reopen v9 target DB and restore the v8 backup
    initDatabase({ path: dbPath })
    const staged = validateArchive(v8ZipBuf, { dbPath })
    assert.equal(staged.manifest.schemaVersion, 8)
    assert.equal(staged.preview.tables.schedule_classes.incoming, 0)

    const res = applyRestore(staged.opId, { mode: 'replace', dbPath })
    assert.equal(res.counts.tasks, 1)
    assert.equal(Task.findById('from-v8').title, 'V8 Task')
  } finally {
    closeDatabase()
    rmSync(v8Dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  }
})

test('Merge failure mid-transaction rolls back DB rows, unlinks addedFiles, and clears journal', () => {
  const { filesDir, archivesDir, recoveryDir } = getDataPaths({ dbPath })
  mkdirSync(filesDir, { recursive: true })
  writeFileSync(join(filesDir, 'incoming-new.txt'), 'added during merge')
  Task.create({ id: 't-fail-1', title: 'Incoming Task' })

  const backup = createBackup({ dbPath })
  const zipBuf = readFileSync(join(archivesDir, backup.id))

  // Reset live DB + remove incoming file + install failing trigger to force SQL error mid-merge
  Task.remove('t-fail-1')
  rmSync(join(filesDir, 'incoming-new.txt'))
  Task.create({ id: 't-live-keep', title: 'Live Task' })

  const liveDb = getDatabase()
  liveDb.exec(`
    CREATE TRIGGER force_merge_abort BEFORE INSERT ON notes
    BEGIN
      SELECT RAISE(ABORT, 'Injected merge transaction failure');
    END;
  `)
  // Also insert a note row inside incoming zip dryrun DB? First ensure backup has a note or put trigger on tasks:
  liveDb.exec('DROP TRIGGER force_merge_abort;')
  liveDb.exec(`
    CREATE TRIGGER force_task_merge_abort BEFORE INSERT ON tasks
    BEGIN
      SELECT RAISE(ABORT, 'Injected merge failure on tasks');
    END;
  `)

  const staged = validateArchive(zipBuf, { dbPath })
  assert.throws(() => applyRestore(staged.opId, { mode: 'merge', dbPath }), /Injected merge failure on tasks/)

  // Verify rollback: live task only, added file removed, journal cleared
  assert.equal(Task.findAll().length, 1)
  assert.equal(Task.findById('t-live-keep').title, 'Live Task')
  assert.equal(existsSync(join(filesDir, 'incoming-new.txt')), false)
  assert.equal(readJournal(recoveryDir), null)
})

test('crash recovery produces consistent state after crash at EVERY Replace step plus journal durability', () => {
  const crashSteps = [
    'journal_written',
    'prepared',
    'move_old_db',
    'move_old_files',
    'move_new_db',
    'move_new_files',
    'reopen',
  ]

  for (const step of crashSteps) {
    const stepDir = mkdtempSync(join(tmpdir(), `huby-crash-${step}-`))
    try {
      const stepDbPath = join(stepDir, 'test.db')
      closeDatabase()
      initDatabase({ path: stepDbPath })
      const { filesDir, archivesDir, recoveryDir } = getDataPaths({ dbPath: stepDbPath })
      mkdirSync(filesDir, { recursive: true })

      // Build backup (NEW dataset)
      Task.create({ id: 'new-id', title: 'NEW DATASET' })
      writeFileSync(join(filesDir, 'new.txt'), 'NEW_FILE_BYTES')
      const b = createBackup({ dbPath: stepDbPath })
      const zipBuf = readFileSync(join(archivesDir, b.id))

      // Switch live to OLD dataset
      Task.remove('new-id')
      Task.create({ id: 'old-id', title: 'OLD DATASET' })
      rmSync(join(filesDir, 'new.txt'))
      writeFileSync(join(filesDir, 'old.txt'), 'OLD_FILE_BYTES')

      const staged = validateArchive(zipBuf, { dbPath: stepDbPath })

      assert.throws(
        () => applyRestore(staged.opId, { mode: 'replace', dbPath: stepDbPath, _crashAfter: step }),
        (err) => err instanceof SimulatedCrash
      )

      if (step === 'journal_written') {
        const j = readJournal(recoveryDir)
        assert.ok(j, 'journal must already be durably written before renames start')
        assert.equal(j.phase, 'swapping')
      }

      closeDatabase()
      recoverPendingOperations({ dbPath: stepDbPath })
      const dbAfter = initDatabase({ path: stepDbPath })
      assert.equal(dbAfter.prepare('PRAGMA quick_check').get().quick_check, 'ok')
      assert.equal(readJournal(recoveryDir), null, `journal must be cleared after recovery (${step})`)

      const tasks = Task.findAll()
      assert.equal(tasks.length, 1, `expected single dataset row count after ${step} crash`)

      const hasOldFile = existsSync(join(filesDir, 'old.txt'))
      const hasNewFile = existsSync(join(filesDir, 'new.txt'))

      if (tasks[0].id === 'old-id') {
        assert.equal(hasOldFile, true, `old DB must pair with old.txt (${step})`)
        assert.equal(hasNewFile, false, `old DB must not mix with new.txt (${step})`)
      } else {
        assert.equal(tasks[0].id, 'new-id')
        assert.equal(hasNewFile, true, `new DB must pair with new.txt (${step})`)
        assert.equal(hasOldFile, false, `new DB must not mix with old.txt (${step})`)
      }
    } finally {
      closeDatabase()
      rmSync(stepDir, { recursive: true, force: true })
    }
  }
})

test('maintenance middleware returns 503 for /api/* while keeping /api/health returning 200', async () => {
  const server = createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  const baseUrl = `http://127.0.0.1:${port}`

  try {
    setMaintenance(true)
    const tasks503 = await fetch(`${baseUrl}/api/tasks`, { headers: { Connection: 'close' } })
    assert.equal(tasks503.status, 503)

    const health200 = await fetch(`${baseUrl}/api/health`, { headers: { Connection: 'close' } })
    assert.equal(health200.status, 200)

    setMaintenance(false)
    const tasks200 = await fetch(`${baseUrl}/api/tasks`, { headers: { Connection: 'close' } })
    assert.equal(tasks200.status, 200)
  } finally {
    setMaintenance(false)
    server.closeAllConnections?.()
    await new Promise((resolve) => server.close(resolve))
  }
})
