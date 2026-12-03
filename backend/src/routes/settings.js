import { Router } from 'express'
import { getSettings, upsertSettings } from '../controllers/settingsController.js'

const router = Router()

router.get('/', getSettings)
router.put('/', upsertSettings)

export default router
