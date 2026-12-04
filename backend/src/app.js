import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import taskRoutes from './routes/task.js'
import noteRoutes from './routes/note.js'
import resourceRoutes from './routes/resource.js'
import learningRoutes from './routes/learning.js'
import libraryRoutes from './routes/library.js'
import profileRoutes from './routes/profile.js'
import settingsRoutes from './routes/settings.js'
import scheduleRoutes from './routes/schedule.js'
import focusRoutes from './routes/focus.js'
import backupRoutes from './routes/backups.js'
import { notFound } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'
import { maintenanceMiddleware } from './middleware/maintenance.js'

const app = express()

const corsOrigin = process.env.CORS_ORIGIN || '*'
app.use(cors({ origin: corsOrigin === '*' ? true : corsOrigin.split(',') }))
app.use(express.json())
app.use(morgan('dev'))

app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'API is up and running.' })
})

app.use(maintenanceMiddleware)

app.use('/api/tasks', taskRoutes)
app.use('/api/notes', noteRoutes)
app.use('/api/resources', resourceRoutes)
app.use('/api/learning', learningRoutes)
app.use('/api/library', libraryRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/schedule', scheduleRoutes)
app.use('/api/focus-sessions', focusRoutes)
app.use('/api/backups', backupRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
