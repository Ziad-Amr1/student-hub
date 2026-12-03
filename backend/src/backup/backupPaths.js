import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { getDatabasePath } from '../db/init.js'
import { resolveDbPath } from '../db/paths.js'

export function getDataPaths({ dbPath } = {}) {
  const resolvedDbPath =
    dbPath && dbPath !== ':memory:'
      ? dbPath
      : getDatabasePath() && getDatabasePath() !== ':memory:'
        ? getDatabasePath()
        : resolveDbPath()

  const dataDir = dirname(resolvedDbPath)
  return {
    dataDir,
    dbPath: resolvedDbPath,
    filesDir: join(dataDir, 'files'),
    archivesDir: join(dataDir, 'backups', 'archives'),
    recoveryDir: join(dataDir, 'recovery'),
  }
}

export function ensureDirs(opts = {}) {
  const paths = getDataPaths(opts)
  mkdirSync(paths.filesDir, { recursive: true })
  mkdirSync(paths.archivesDir, { recursive: true })
  mkdirSync(paths.recoveryDir, { recursive: true })
  return paths
}
