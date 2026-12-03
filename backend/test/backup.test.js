import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { unzipSync } from 'fflate'
import app from '../src/app.js'
import { initDatabase, closeDatabase } from '../src/db/init.js'
import { sha256 } from '../src/backup/manifest.js'
import { getDataPaths } from '../src/backup/backupPaths.js'
import * as Task from '../src/models/Task.js'
import * as ScheduleClass from '../src/models/ScheduleClass.js'

let dir
let dbPath
let server
let baseUrl

async function apiRequest(method, path, body) {
  const headers = { Connection: 'close' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, body: await res.json(), res }
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'huby-backup-'))
  dbPath = join(dir, 'test.db')
  initDatabase({ path: dbPath })
  server = createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

afterEach(async () => {
  server.closeAllConnections?.()
  await new Promise((resolve) => server.close(resolve))
  closeDatabase()
  rmSync(dir, { recursive: true, force: true })
})

test('creates verified ZIP backup with matching SHA-256 manifest, DB snapshot, workspace.json, and filesDir entries', async () => {
  Task.create({ title: 'Study for exam', priority: 'high' })
  ScheduleClass.create({
    title: 'Compilers',
    day: 'monday',
    startTime: '09:00',
    endTime: '10:30',
  })

  const { filesDir, archivesDir } = getDataPaths({ dbPath })
  mkdirSync(join(filesDir, 'audio'), { recursive: true })
  const noteFileBytes = Buffer.from('attachment hello world', 'utf8')
  const audioBytes = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8])
  writeFileSync(join(filesDir, 'syllabus.txt'), noteFileBytes)
  writeFileSync(join(filesDir, 'audio', 'clip.webm'), audioBytes)

  const createRes = await apiRequest('POST', '/api/backups', { note: 'Before finals' })
  assert.equal(createRes.status, 201)
  assert.equal(createRes.body.success, true)

  const created = createRes.body.data
  assert.match(created.id, /^huby-backup-[0-9]{8}-[0-9]{6}-[0-9a-f]{8}\.zip$/)
  assert.equal(created.manifest.note, 'Before finals')
  assert.equal(created.manifest.recordCounts.tasks, 1)
  assert.equal(created.manifest.recordCounts.schedule_classes, 1)
  assert.equal(created.manifest.files.length, 2)

  const zipPath = join(archivesDir, created.id)
  assert.ok(existsSync(zipPath), 'zip archive must exist on disk')

  const entries = unzipSync(new Uint8Array(readFileSync(zipPath)))
  const manifest = JSON.parse(Buffer.from(entries['manifest.json']).toString('utf8'))
  assert.equal(manifest.backupId, created.manifest.backupId)

  const dbBuf = Buffer.from(entries['data/huby.snapshot.db'])
  assert.equal(dbBuf.length, manifest.db.size)
  assert.equal(sha256(dbBuf), manifest.db.sha256)

  const snapDbPath = join(dir, 'unzipped-snap.db')
  writeFileSync(snapDbPath, dbBuf)
  const snapDb = new DatabaseSync(snapDbPath)
  assert.equal(snapDb.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  assert.equal(snapDb.prepare('SELECT COUNT(*) AS c FROM tasks').get().c, 1)
  snapDb.close()

  const wsBuf = Buffer.from(entries['data/workspace.json'])
  assert.equal(wsBuf.length, manifest.workspace.size)
  assert.equal(sha256(wsBuf), manifest.workspace.sha256)
  const ws = JSON.parse(wsBuf.toString('utf8'))
  assert.equal(ws.tasks[0].title, 'Study for exam')

  assert.equal(sha256(Buffer.from(entries['files/syllabus.txt'])), sha256(noteFileBytes))
  assert.equal(sha256(Buffer.from(entries['files/audio/clip.webm'])), sha256(audioBytes))

  // List, download, and delete
  const listRes = await apiRequest('GET', '/api/backups')
  assert.equal(listRes.status, 200)
  assert.equal(listRes.body.data.length, 1)
  assert.equal(listRes.body.data[0].id, created.id)

  const dlRes = await fetch(`${baseUrl}/api/backups/${created.id}/download`)
  assert.equal(dlRes.status, 200)
  const dlBuf = Buffer.from(await dlRes.arrayBuffer())
  assert.equal(dlBuf.length, created.size)

  const delRes = await apiRequest('DELETE', `/api/backups/${created.id}`)
  assert.equal(delRes.status, 200)
  assert.equal(existsSync(zipPath), false)
})

test('rejects path-traversal backup IDs with HTTP 400', async () => {
  const resDownload = await fetch(`${baseUrl}/api/backups/${encodeURIComponent('../../huby.db')}/download`)
  assert.equal(resDownload.status, 400)

  const resDelete = await apiRequest('DELETE', `/api/backups/${encodeURIComponent('..\\evil.zip')}`)
  assert.equal(resDelete.status, 400)
})
