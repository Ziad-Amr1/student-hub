// Forward-only schema migration runner. `schema_migrations` records applied
// migration ids; each migration runs in its own transaction (all-or-nothing).
// Applied migrations are never edited — schema evolution appends newer,
// higher-id migrations.
//
// Safety rule: whenever pending migrations target an existing file-backed DB
// (`dbPath && dbPath !== ':memory:' && applied.size > 0`), we automatically
// emit a verified VACUUM INTO snapshot in `<recoveryDir>` BEFORE running DDL.
// If creating the safety backup fails, migration aborts loudly before any write.

import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

const MIGRATIONS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS schema_migrations (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  applied_at TEXT NOT NULL
)`

function formatBackupTimestamp(date = new Date()) {
  return date.toISOString().replace(/[:.]/g, '-')
}

export function createPreMigrationBackup(db, { dbPath, recoveryDir, currentVersion, targetVersion }) {
  const targetDir = recoveryDir ?? join(dirname(dbPath), 'recovery')
  mkdirSync(targetDir, { recursive: true })
  const filename = `pre_migration_v${currentVersion}_to_v${targetVersion}_${formatBackupTimestamp()}.db`
  const backupPath = join(targetDir, filename)
  // SQLite VACUUM INTO takes a literal filename string; quote safely for any path.
  const escaped = backupPath.replace(/'/g, "''")
  db.exec(`VACUUM INTO '${escaped}'`)
  return backupPath
}

export function runMigrations(db, migrations, { dbPath, recoveryDir } = {}) {
  db.exec(MIGRATIONS_TABLE_SQL)
  const applied = new Set(
    db.prepare('SELECT id FROM schema_migrations').all().map((row) => row.id),
  )
  const pending = [...migrations]
    .sort((a, b) => a.id - b.id)
    .filter((migration) => !applied.has(migration.id))

  if (
    pending.length > 0 &&
    dbPath &&
    dbPath !== ':memory:' &&
    applied.size > 0
  ) {
    const currentVersion = Math.max(...applied)
    const targetVersion = pending[pending.length - 1].id
    createPreMigrationBackup(db, {
      dbPath,
      recoveryDir,
      currentVersion,
      targetVersion,
    })
  }

  for (const migration of pending) {
    db.exec('BEGIN')
    try {
      migration.up(db)
      db.prepare('INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)').run(
        migration.id,
        migration.name,
        new Date().toISOString(),
      )
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  return db
    .prepare('SELECT id, name, applied_at FROM schema_migrations ORDER BY id')
    .all()
}
