import { Router } from 'express'
import {
  listClasses,
  createClass,
  updateClass,
  deleteClass,
} from '../controllers/scheduleController.js'

const router = Router()

router.get('/', listClasses)
router.post('/', createClass)
router.put('/:id', updateClass)
router.delete('/:id', deleteClass)

export default router
