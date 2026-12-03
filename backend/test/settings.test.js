import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import app from '../src/app.js'
import { initDatabase, closeDatabase } from '../src/db/init.js'
import * as Task from '../src/models/Task.js'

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
  dir = mkdtempSync(join(tmpdir(), 'huby-settings-'))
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

test('GET /api/settings returns sensible defaults on fresh installation', async () => {
  const res = await apiRequest('GET', '/api/settings')
  assert.equal(res.status, 200)
  assert.equal(res.body.success, true)
  assert.equal(res.body.data.language, 'system')
  assert.equal(res.body.data.theme, 'system')
  assert.equal(res.body.data.font, 'default')
  assert.equal(res.body.data.fontSize, 'md')
  assert.equal(res.body.data.onboardingCompleted, false)
  assert.equal(typeof res.body.data.enabledFeatures, 'object')
  assert.equal(res.body.data.enabledFeatures.finance, false)
})

test('PUT /api/settings persists language, theme, font, fontSize, and feature flags across DB restarts', async () => {
  const putRes = await apiRequest('PUT', '/api/settings', {
    language: 'ar',
    theme: 'dark',
    font: 'arabic',
    fontSize: 'lg',
    enabledFeatures: { flashcards: true, dictionary: true },
    moduleConfigs: { flashcards: { dailyLimit: 20 } },
  })

  assert.equal(putRes.status, 200)
  assert.equal(putRes.body.data.language, 'ar')
  assert.equal(putRes.body.data.theme, 'dark')
  assert.equal(putRes.body.data.font, 'arabic')
  assert.equal(putRes.body.data.fontSize, 'lg')
  assert.equal(putRes.body.data.enabledFeatures.flashcards, true)
  assert.equal(putRes.body.data.enabledFeatures.dictionary, true)
  assert.deepEqual(putRes.body.data.moduleConfigs, { flashcards: { dailyLimit: 20 } })

  // Partial update only updating theme preserves language & moduleConfigs
  const partialRes = await apiRequest('PUT', '/api/settings', { theme: 'light' })
  assert.equal(partialRes.status, 200)
  assert.equal(partialRes.body.data.theme, 'light')
  assert.equal(partialRes.body.data.language, 'ar')
  assert.equal(partialRes.body.data.enabledFeatures.flashcards, true)
  assert.deepEqual(partialRes.body.data.moduleConfigs, { flashcards: { dailyLimit: 20 } })

  // Simulate process restart against same SQLite file
  closeDatabase()
  initDatabase({ path: dbPath })

  const afterRestart = await apiRequest('GET', '/api/settings')
  assert.equal(afterRestart.status, 200)
  assert.equal(afterRestart.body.data.theme, 'light')
  assert.equal(afterRestart.body.data.language, 'ar')
  assert.equal(afterRestart.body.data.font, 'arabic')
  assert.equal(afterRestart.body.data.fontSize, 'lg')
  assert.equal(afterRestart.body.data.enabledFeatures.flashcards, true)
})

test('PUT /api/settings rejects invalid enums and invalid feature flag types cleanly with 400', async () => {
  const badLang = await apiRequest('PUT', '/api/settings', { language: 'fr' })
  assert.equal(badLang.status, 400)

  const badTheme = await apiRequest('PUT', '/api/settings', { theme: 'neon' })
  assert.equal(badTheme.status, 400)

  const badFeatures = await apiRequest('PUT', '/api/settings', {
    enabledFeatures: { flashcards: 'yes' },
  })
  assert.equal(badFeatures.status, 400)
})

test('disabling an optional feature never deletes its moduleConfigs or existing workspace data', async () => {
  Task.create({ title: 'Keep task safe' })

  await apiRequest('PUT', '/api/settings', {
    enabledFeatures: { finance: true },
    moduleConfigs: { finance: { monthlyBudget: 500 } },
  })

  // Disable finance module
  const disabledRes = await apiRequest('PUT', '/api/settings', {
    enabledFeatures: { finance: false },
  })

  assert.equal(disabledRes.status, 200)
  assert.equal(disabledRes.body.data.enabledFeatures.finance, false)
  assert.deepEqual(disabledRes.body.data.moduleConfigs, { finance: { monthlyBudget: 500 } })
  assert.equal(Task.findAll().length, 1, 'existing workspace rows remain untouched')

  // Re-enable finance module — config is still there
  const reEnabled = await apiRequest('PUT', '/api/settings', {
    enabledFeatures: { finance: true },
  })
  assert.equal(reEnabled.body.data.enabledFeatures.finance, true)
  assert.deepEqual(reEnabled.body.data.moduleConfigs, { finance: { monthlyBudget: 500 } })
})
