import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdtempSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { initDatabase, closeDatabase, getDatabase } from '../src/db/init.js'
import { runMigrations } from '../src/db/migrations.js'
import { MIGRATIONS, TABLES } from '../src/db/schema.js'

let dir
let dbPath

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'huby-db-'))
  dbPath = join(dir, 'test.db')
})

afterEach(() => {
  closeDatabase()
  rmSync(dir, { recursive: true, force: true })
})

function tableNames(db) {
  return db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
    .all()
    .map((row) => row.name)
}

test('creates the database file and applies the initial schema', () => {
  const db = initDatabase({ path: dbPath })
  assert.equal(getDatabase(), db)
  assert.ok(existsSync(dbPath), 'database file should exist on disk')
  const names = tableNames(db)
  for (const table of [...TABLES, 'schema_migrations', 'app_meta']) {
    assert.ok(names.includes(table), `expected table ${table} to exist`)
  }
  assert.equal(names.length, TABLES.length + 2)
})

test('records applied migrations in schema_migrations', () => {
  const db = initDatabase({ path: dbPath })
  const rows = db.prepare('SELECT id, name, applied_at FROM schema_migrations ORDER BY id').all()
  assert.equal(rows.length, 9)
  assert.equal(rows[0].id, 1)
  assert.equal(rows[0].name, 'create_initial_domains')
  assert.equal(rows[1].id, 2)
  assert.equal(rows[1].name, 'create_app_meta')
  assert.equal(rows[2].id, 3)
  assert.equal(rows[2].name, 'create_library')
  assert.equal(rows[3].id, 4)
  assert.equal(rows[3].name, 'add_library_total_pages')
  assert.equal(rows[4].id, 5)
  assert.equal(rows[4].name, 'add_task_category')
  assert.equal(rows[5].id, 6)
  assert.equal(rows[5].name, 'add_note_tags')
  assert.equal(rows[6].id, 7)
  assert.equal(rows[6].name, 'allow_skill_category_in_learning')
  assert.equal(rows[7].id, 8)
  assert.equal(rows[7].name, 'create_app_settings')
  assert.equal(rows[8].id, 9)
  assert.equal(rows[8].name, 'create_schedule_and_focus')
  for (const row of rows) {
    assert.ok(typeof row.applied_at === 'string' && row.applied_at.length > 0)
  }
})

test('is idempotent when migrations are applied twice', () => {
  const db = initDatabase({ path: dbPath })
  runMigrations(db, MIGRATIONS)
  const rows = db.prepare('SELECT id FROM schema_migrations').all()
  assert.equal(rows.length, 9)
  assert.deepEqual(tableNames(db).sort(), [...TABLES, 'schema_migrations', 'app_meta'].sort())
})

test('enables WAL journal mode and leaves foreign-key enforcement off', () => {
  const db = initDatabase({ path: dbPath })
  assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal')
  assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 0)
})

test('rolls back a failing migration completely', () => {
  const db = initDatabase({ path: dbPath, migrations: [] })
  const failing = [
    {
      id: 901,
      name: 'broken',
      up: (context) => {
        context.exec('CREATE TABLE partial_rollback (id TEXT)')
        throw new Error('boom')
      },
    },
  ]
  assert.throws(() => runMigrations(db, failing), /boom/)
  assert.ok(!tableNames(db).includes('partial_rollback'), 'failed migration must roll back')
  assert.equal(db.prepare('SELECT id FROM schema_migrations').all().length, 0)
})

// --- Sprint 11 phase 2 — migration v5 add_task_category ------------------------

test('v5 upgrades a v1-v4 database additively and backfills nothing', () => {
  // A database left behind by the previous release: migrations 1-4 only, with a
  // task written before `category` existed.
  const db = initDatabase({ path: dbPath, migrations: MIGRATIONS.filter((m) => m.id <= 4) })
  db.prepare(
    `INSERT INTO tasks (id, title, description, priority, status, dueDate, createdAt)
     VALUES ('task-legacy', 'Legacy task', 'Written before v5', 'high', 'done',
             '2026-09-20T00:00:00.000Z', '2026-09-01T00:00:00.000Z')`,
  ).run()
  assert.deepEqual(
    db
      .prepare('SELECT id FROM schema_migrations ORDER BY id')
      .all()
      .map((row) => row.id),
    [1, 2, 3, 4],
    'the pre-upgrade database is at v1-v4',
  )

  // Applying v5 on top must preserve the existing row byte-for-byte.
  runMigrations(db, MIGRATIONS)

  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get('task-legacy')
  assert.equal(row.title, 'Legacy task')
  assert.equal(row.description, 'Written before v5')
  assert.equal(row.priority, 'high')
  assert.equal(row.status, 'done')
  assert.equal(row.dueDate, '2026-09-20T00:00:00.000Z')
  assert.equal(row.createdAt, '2026-09-01T00:00:00.000Z')
  assert.equal(
    row.category,
    null,
    'existing rows must stay uncategorized - no backfill by design',
  )

  const ids = db.prepare('SELECT id FROM schema_migrations ORDER BY id').all().map((r) => r.id)
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7, 8, 9])
})

test('v5 category column is nullable and free-text (no CHECK vocabulary)', () => {
  const db = initDatabase({ path: dbPath })

  const info = db.prepare('PRAGMA table_info(tasks)').all()
  const category = info.find((column) => column.name === 'category')
  assert.ok(category, 'tasks.category column must exist after v5')
  assert.equal(category.type, 'TEXT')
  assert.equal(category.notnull, 0, 'category must be nullable')
  assert.equal(
    category.dflt_value,
    null,
    'no column default - absent means the client sent nothing, not a magic value',
  )

  // A free-text value the Model accepts must never be rejected by the DB:
  // mixed case, spaces, and a long-ish label all round-trip.
  const cases = ['Exam prep', '  spaced  ', 'C++ / OOP', 'مراجعة']
  for (const [index, value] of cases.entries()) {
    db.prepare(
      `INSERT INTO tasks (id, title, priority, status, createdAt, category)
       VALUES (?, 'T', 'medium', 'unstarted', '2026-09-28T00:00:00.000Z', ?)`,
    ).run(`free-${index}`, value)
  }
  const stored = db
    .prepare("SELECT category FROM tasks WHERE id LIKE 'free-%' ORDER BY id")
    .all()
    .map((row) => row.category)
  assert.deepEqual(stored, cases, 'category is stored verbatim; trimming is the Model\'s job')

  // NULL is accepted so the column can be cleared.
  db.prepare(
    `INSERT INTO tasks (id, title, priority, status, createdAt, category)
     VALUES ('free-null', 'T', 'medium', 'unstarted', '2026-09-28T00:00:00.000Z', NULL)`,
  ).run()
  assert.equal(db.prepare('SELECT category FROM tasks WHERE id = ?').get('free-null').category, null)
})

// --- Sprint 11 phase 4 — migration v6 add_note_tags --------------------------

test('v6 upgrades a v1-v5 database additively and gives legacy notes an empty tag array', () => {
  // A database left behind by the previous release: migrations 1-5 only, with a
  // note written before `tags` existed.
  const db = initDatabase({ path: dbPath, migrations: MIGRATIONS.filter((m) => m.id <= 5) })
  db.prepare(
    `INSERT INTO notes (id, title, content, category, pinned, createdAt, updatedAt)
     VALUES ('note-legacy', 'Legacy note', 'Written before v6', 'exam', 0,
             '2026-09-01T00:00:00.000Z', '2026-09-01T00:00:00.000Z')`,
  ).run()
  assert.deepEqual(
    db
      .prepare('SELECT id FROM schema_migrations ORDER BY id')
      .all()
      .map((row) => row.id),
    [1, 2, 3, 4, 5],
    'the pre-upgrade database is at v1-v5',
  )

  // Applying v6 on top must preserve the existing row byte-for-byte.
  runMigrations(db, MIGRATIONS)

  const row = db.prepare('SELECT * FROM notes WHERE id = ?').get('note-legacy')
  assert.equal(row.title, 'Legacy note')
  assert.equal(row.content, 'Written before v6')
  assert.equal(row.category, 'exam')
  assert.equal(row.pinned, 0)
  assert.equal(row.updatedAt, '2026-09-01T00:00:00.000Z')
  assert.equal(
    row.tags,
    '[]',
    'legacy notes must read back as an empty tag array - no backfill by design',
  )

  const ids = db.prepare('SELECT id FROM schema_migrations ORDER BY id').all().map((r) => r.id)
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7, 8, 9])
})

test('v6 tags column is a NOT NULL JSON-text array column defaulting to an empty array', () => {
  const db = initDatabase({ path: dbPath })

  const info = db.prepare('PRAGMA table_info(notes)').all()
  const tags = info.find((column) => column.name === 'tags')
  assert.ok(tags, 'notes.tags column must exist after v6')
  assert.equal(tags.type, 'TEXT')
  assert.equal(tags.notnull, 1, 'tags column must be NOT NULL')
  assert.equal(
    tags.dflt_value,
    "'[]'",
    'the column default is the empty JSON array, so omitting tags is "no tags"',
  )

  // A note created without tags round-trips as the JSON array [], and a JSON
  // array with mixed content round-trips verbatim at the storage layer (the
  // Model — not the DB — owns normalization).
  db.prepare(
    `INSERT INTO notes (id, title, content, createdAt, updatedAt, tags)
     VALUES ('default-tags', 'T', 'C', '2026-09-28T00:00:00.000Z', '2026-09-28T00:00:00.000Z',
             '[" React ", "REACT", ""]')`,
  ).run()
  const stored = db.prepare("SELECT tags FROM notes WHERE id = 'default-tags'").get()
  assert.equal(stored.tags, '[" React ", "REACT", ""]', 'storage layer stores tags verbatim')
})

// --- Migration v7 allow_skill_category_in_learning --------------------------

test('v7 upgrades a v1-v6 database additively and permits skill category in learning', () => {
  const db = initDatabase({ path: dbPath, migrations: MIGRATIONS.filter((m) => m.id <= 6) })
  db.prepare(
    `INSERT INTO learning (id, title, category, status, progress, pinned, createdAt, updatedAt)
     VALUES ('learn-legacy', 'Legacy course', 'course', 'in-progress', 40, 0,
             '2026-09-01T00:00:00.000Z', '2026-09-01T00:00:00.000Z')`,
  ).run()

  runMigrations(db, MIGRATIONS)

  const legacy = db.prepare('SELECT * FROM learning WHERE id = ?').get('learn-legacy')
  assert.equal(legacy.title, 'Legacy course')
  assert.equal(legacy.category, 'course')
  assert.equal(legacy.progress, 40)

  // Inserting 'skill' category must succeed
  db.prepare(
    `INSERT INTO learning (id, title, category, status, progress, pinned, createdAt, updatedAt)
     VALUES ('learn-skill', 'System Design', 'skill', 'in-progress', 20, 0,
             '2026-11-30T00:00:00.000Z', '2026-11-30T00:00:00.000Z')`,
  ).run()

  const skill = db.prepare('SELECT * FROM learning WHERE id = ?').get('learn-skill')
  assert.equal(skill.title, 'System Design')
  assert.equal(skill.category, 'skill')
})

// --- Migration v8 create_app_settings + pre-migration safety backup ----------

test('v8 upgrades a v1-v7 database, creates a verified pre-migration safety backup, and preserves existing rows', () => {
  initDatabase({ path: dbPath, migrations: MIGRATIONS.filter((m) => m.id <= 7) })
  const dbBefore = getDatabase()
  dbBefore.prepare(
    `INSERT INTO notes (id, title, content, createdAt, updatedAt, tags)
     VALUES ('note-v7', 'Keep me', 'Existing user note', '2026-11-01T00:00:00.000Z', '2026-11-01T00:00:00.000Z', '["rtl"]')`,
  ).run()
  closeDatabase()

  const recoveryDir = join(dir, 'recovery')
  const dbAfter = initDatabase({ path: dbPath, recoveryDir })
  const targetVersion = Math.max(...MIGRATIONS.map((m) => m.id))

  // 1. Verify pre-migration safety backup exists and passes integrity_check
  assert.ok(existsSync(recoveryDir), 'recovery folder must be created before migrating')
  const backups = readdirSync(recoveryDir).filter((f) => f.startsWith(`pre_migration_v7_to_v${targetVersion}_`))
  assert.equal(backups.length, 1, `expected exactly one pre-migration v7 -> v${targetVersion} safety snapshot`)

  const backupDb = new DatabaseSync(join(recoveryDir, backups[0]))
  const integrity = backupDb.prepare('PRAGMA integrity_check').get()
  assert.equal(integrity.integrity_check, 'ok')
  const backupMigrations = backupDb.prepare('SELECT id FROM schema_migrations ORDER BY id').all().map((r) => r.id)
  assert.deepEqual(backupMigrations, [1, 2, 3, 4, 5, 6, 7], 'safety backup must reflect pre-migration v7 state')
  backupDb.close()

  // 2. Verify live DB upgraded cleanly & preserved existing records
  assert.ok(tableNames(dbAfter).includes('app_settings'))
  const note = dbAfter.prepare('SELECT * FROM notes WHERE id = ?').get('note-v7')
  assert.equal(note.title, 'Keep me')
  assert.equal(note.content, 'Existing user note')
})

test('v8 safely upgrades an isolated copy of the real v7 backend/data/huby.db preserving all records', () => {
  const realDbPath = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'huby.db')
  if (!existsSync(realDbPath)) return

  const isoCopyPath = join(dir, 'isolated-real-huby.db')
  copyFileSync(realDbPath, isoCopyPath)
  if (existsSync(`${realDbPath}-wal`)) copyFileSync(`${realDbPath}-wal`, `${isoCopyPath}-wal`)
  if (existsSync(`${realDbPath}-shm`)) copyFileSync(`${realDbPath}-shm`, `${isoCopyPath}-shm`)

  // Read baseline counts & sample IDs from the isolated copy before running v8
  const preDb = new DatabaseSync(isoCopyPath)
  const coreTables = ['tasks', 'notes', 'resources', 'learning', 'library', 'profile']
  const preCounts = Object.fromEntries(
    coreTables.map((t) => [t, preDb.prepare(`SELECT COUNT(*) AS c FROM "${t}"`).get().c]),
  )
  preDb.close()

  const recoveryDir = join(dir, 'real-copy-recovery')
  const upgraded = initDatabase({ path: isoCopyPath, recoveryDir })

  assert.ok(tableNames(upgraded).includes('app_settings'))
  for (const t of coreTables) {
    const postCount = upgraded.prepare(`SELECT COUNT(*) AS c FROM "${t}"`).get().c
    assert.equal(postCount, preCounts[t], `Row count changed unexpectedly for ${t} during real v7->v8 copy test`)
  }
})

test('aborts migration loudly before running DDL if pre-migration safety backup fails', () => {
  const db = initDatabase({ path: dbPath, migrations: MIGRATIONS.filter((m) => m.id <= 7) })
  const badRecoveryPath = join(dir, 'not-a-directory.txt')
  // Create a regular file where recoveryDir wants a directory so mkdirSync/VACUUM INTO fails
  copyFileSync(dbPath, badRecoveryPath)

  assert.throws(() => {
    runMigrations(db, MIGRATIONS, { dbPath, recoveryDir: join(badRecoveryPath, 'nested') })
  })
  assert.ok(!tableNames(db).includes('app_settings'), 'DDL must not run when safety backup fails')
})
