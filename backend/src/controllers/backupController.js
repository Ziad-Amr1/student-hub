import { createBackup, deleteBackup, getBackupPath, listBackups } from '../backup/createBackup.js'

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
