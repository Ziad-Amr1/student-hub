import { Router } from 'express'
import {
  listFocusSessions,
  createFocusSession,
  updateFocusSession,
  deleteFocusSession,
  clearFocusSessions,
} from '../controllers/focusController.js'

const router = Router()

router.get('/', listFocusSessions)
router.post('/', createFocusSession)
router.delete('/', clearFocusSessions)
router.put('/:id', updateFocusSession)
router.delete('/:id', deleteFocusSession)

export default router
