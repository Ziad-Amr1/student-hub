import { readFileSync } from 'node:fs'
import { createBackup, deleteBackup, getBackupPath, listBackups } from '../backup/createBackup.js'
import { applyRestore, cancelRestore, validateArchive } from '../backup/restore.js'
import { ApiError } from '../utils/ApiError.js'

export function listAllBackups(req, res) {
  const backups = listBackups()
  res.status(200).json({ success: true, count: backups.length, data: backups })
}

export function createNewBackup(req, res) {
  const note = req.body?.note
  const result = createBackup({ note })
  res.status(201).json({ success: true, data: result })
}

export function downloadBackup(req, res, next) {
  const fullPath = getBackupPath(req.params.id)
  res.download(fullPath, req.params.id, (err) => {
    if (err && !res.headersSent) next(err)
  })
}

export function removeBackup(req, res) {
  deleteBackup(req.params.id)
  res.status(200).json({ success: true, message: 'Backup deleted successfully.' })
}

export function validateUploadedBackup(req, res) {
  if (!Buffer.isBuffer(req.body)) {
    throw new ApiError(400, 'Expected binary ZIP archive body.')
  }
  const result = validateArchive(req.body)
  res.status(200).json({ success: true, data: result })
}

export function validateStoredBackup(req, res) {
  const fullPath = getBackupPath(req.params.id)
  const buffer = readFileSync(fullPath)
  const result = validateArchive(buffer)
  res.status(200).json({ success: true, data: result })
}

export function applyStagedRestore(req, res) {
  const { mode = 'merge', conflict = 'skip' } = req.body ?? {}
  if (!['merge', 'replace'].includes(mode)) {
    throw new ApiError(400, "'mode' must be 'merge' or 'replace'.")
  }
  if (!['skip', 'overwrite'].includes(conflict)) {
    throw new ApiError(400, "'conflict' must be 'skip' or 'overwrite'.")
  }
  const result = applyRestore(req.params.opId, { mode, conflict })
  res.status(200).json({ success: true, data: result })
}

export function cancelStagedRestore(req, res) {
  cancelRestore(req.params.opId)
  res.status(200).json({ success: true, message: 'Staged restore cancelled.' })
}
