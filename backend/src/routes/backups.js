import express, { Router } from 'express'
import {
  applyStagedRestore,
  cancelStagedRestore,
  createNewBackup,
  downloadBackup,
  listAllBackups,
  removeBackup,
  validateStoredBackup,
  validateUploadedBackup,
} from '../controllers/backupController.js'

const router = Router()

router.get('/', listAllBackups)
router.post('/', createNewBackup)
router.post(
  '/restore/validate',
  express.raw({ type: ['application/zip', 'application/octet-stream'], limit: '100mb' }),
  validateUploadedBackup
)
router.post('/restore/:opId/apply', applyStagedRestore)
router.delete('/restore/:opId', cancelStagedRestore)
router.get('/:id/download', downloadBackup)
router.post('/:id/validate', validateStoredBackup)
router.delete('/:id', removeBackup)

export default router
