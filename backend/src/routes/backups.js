import { Router } from 'express'
import {
  createNewBackup,
  downloadBackup,
  listAllBackups,
  removeBackup,
} from '../controllers/backupController.js'

const router = Router()

router.get('/', listAllBackups)
router.post('/', createNewBackup)
router.get('/:id/download', downloadBackup)
router.delete('/:id', removeBackup)

export default router
