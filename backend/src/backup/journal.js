import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeSync,
} from 'node:fs'
import { join } from 'node:path'

const JOURNAL_FILE = 'pending_op.json'
const JOURNAL_TMP = 'pending_op.json.tmp'

export function writeJournal(recoveryDir, obj) {
  mkdirSync(recoveryDir, { recursive: true })
  const tmpPath = join(recoveryDir, JOURNAL_TMP)
  const finalPath = join(recoveryDir, JOURNAL_FILE)
  const payload = Buffer.from(JSON.stringify(obj, null, 2), 'utf8')

  const fd = openSync(tmpPath, 'w')
  try {
    writeSync(fd, payload, 0, payload.length)
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }

  renameSync(tmpPath, finalPath)

  // Directory fsync where supported (Windows throws EPERM/EISDIR on directory openSync)
  try {
    const dirFd = openSync(recoveryDir, 'r')
    try {
      fsyncSync(dirFd)
    } finally {
      closeSync(dirFd)
    }
  } catch {
    // unsupported on Windows
  }

  return finalPath
}

export function readJournal(recoveryDir) {
  const finalPath = join(recoveryDir, JOURNAL_FILE)
  if (!existsSync(finalPath)) return null
  try {
    return JSON.parse(readFileSync(finalPath, 'utf8'))
  } catch {
    return null
  }
}

export function clearJournal(recoveryDir) {
  rmSync(join(recoveryDir, JOURNAL_FILE), { force: true })
  rmSync(join(recoveryDir, JOURNAL_TMP), { force: true })
}
