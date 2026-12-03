import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import app from '../src/app.js'
import { initDatabase, closeDatabase } from '../src/db/init.js'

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
  return { status: res.status, body: await res.json() }
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'huby-sched-focus-'))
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

test('schedule classes CRUD round-trip, idempotent create-by-id, and persistence across DB restart', async () => {
  const payload = {
    id: 'cls-algorithms-1',
    title: 'Algorithms',
    day: 'monday',
    startTime: '09:00',
    endTime: '10:30',
    location: 'Hall A',
    instructor: 'Dr. Ada',
    type: 'lecture',
    color: 'blue',
    learningId: null,
  }

  const createRes = await apiRequest('POST', '/api/schedule', payload)
  assert.equal(createRes.status, 201)
  assert.equal(createRes.body.data.id, 'cls-algorithms-1')

  // Idempotent create-by-id returns existing without duplicating
  const dupRes = await apiRequest('POST', '/api/schedule', { ...payload, title: 'Ignored' })
  assert.equal(dupRes.status, 201)
  assert.equal(dupRes.body.data.title, 'Algorithms')

  const listRes = await apiRequest('GET', '/api/schedule')
  assert.equal(listRes.status, 200)
  assert.equal(listRes.body.data.length, 1)

  const putRes = await apiRequest('PUT', '/api/schedule/cls-algorithms-1', {
    location: 'Lab 2',
    endTime: '11:00',
  })
  assert.equal(putRes.status, 200)
  assert.equal(putRes.body.data.location, 'Lab 2')
  assert.equal(putRes.body.data.endTime, '11:00')

  // Reopen DB to verify disk persistence
  closeDatabase()
  initDatabase({ path: dbPath })

  const afterRestart = await apiRequest('GET', '/api/schedule')
  assert.equal(afterRestart.status, 200)
  assert.equal(afterRestart.body.data.length, 1)
  assert.equal(afterRestart.body.data[0].location, 'Lab 2')

  const delRes = await apiRequest('DELETE', '/api/schedule/cls-algorithms-1')
  assert.equal(delRes.status, 200)

  const emptyList = await apiRequest('GET', '/api/schedule')
  assert.equal(emptyList.body.data.length, 0)
})

test('schedule validation rejects bad day, bad time format, endTime <= startTime, and unknown id', async () => {
  const badDay = await apiRequest('POST', '/api/schedule', {
    title: 'Math',
    day: 'funday',
    startTime: '09:00',
    endTime: '10:00',
  })
  assert.equal(badDay.status, 400)

  const badFormat = await apiRequest('POST', '/api/schedule', {
    title: 'Math',
    day: 'tuesday',
    startTime: '25:99',
    endTime: '10:00',
  })
  assert.equal(badFormat.status, 400)

  const badRange = await apiRequest('POST', '/api/schedule', {
    title: 'Math',
    day: 'tuesday',
    startTime: '11:00',
    endTime: '10:00',
  })
  assert.equal(badRange.status, 400)

  const notFoundUpdate = await apiRequest('PUT', '/api/schedule/missing-id', { title: 'Updated' })
  assert.equal(notFoundUpdate.status, 404)

  const notFoundDelete = await apiRequest('DELETE', '/api/schedule/missing-id')
  assert.equal(notFoundDelete.status, 404)
})

test('focus sessions CRUD, bulk clear DELETE /api/focus-sessions, validation, and restart survival', async () => {
  const s1 = await apiRequest('POST', '/api/focus-sessions', {
    id: 'sess-1',
    mode: 'work',
    durationMinutes: 25,
    title: 'Deep Work Sprint',
    learningTitle: 'Systems',
    linkedTaskId: 'task-1',
    linkedLearningId: null,
    completedAt: '2026-12-03T10:00:00.000Z',
  })
  assert.equal(s1.status, 201)

  const s2 = await apiRequest('POST', '/api/focus-sessions', {
    id: 'sess-2',
    mode: 'break',
    durationMinutes: 5,
    title: 'Short Break',
    completedAt: '2026-12-03T10:30:00.000Z',
  })
  assert.equal(s2.status, 201)

  const badDuration = await apiRequest('POST', '/api/focus-sessions', {
    title: 'Invalid',
    durationMinutes: 0,
    completedAt: '2026-12-03T11:00:00.000Z',
  })
  assert.equal(badDuration.status, 400)

  const notFound = await apiRequest('DELETE', '/api/focus-sessions/does-not-exist')
  assert.equal(notFound.status, 404)

  closeDatabase()
  initDatabase({ path: dbPath })

  const listAfterRestart = await apiRequest('GET', '/api/focus-sessions')
  assert.equal(listAfterRestart.status, 200)
  assert.equal(listAfterRestart.body.data.length, 2)

  const clearRes = await apiRequest('DELETE', '/api/focus-sessions')
  assert.equal(clearRes.status, 200)
  assert.equal(clearRes.body.count, 2)

  const afterClear = await apiRequest('GET', '/api/focus-sessions')
  assert.equal(afterClear.body.data.length, 0)
})
