import 'dotenv/config'
import { initDatabase } from './src/db/init.js'
import { runLegacyJsonMigration } from './src/db/legacyMigration.js'
import { recoverPendingOperations } from './src/backup/restore.js'
import app from './src/app.js'

const PORT = process.env.PORT || 5000

// Startup order (S2 + Stage 3 contract): recover any interrupted filesystem/DB
// restore BEFORE opening the live DB, then apply pending schema migrations and
// legacy JSON migration. The server must NOT listen until verified.
recoverPendingOperations()
initDatabase()
try {
  runLegacyJsonMigration()
} catch (error) {
  console.error('[huby] Legacy JSON → SQLite migration FAILED — refusing to start.')
  console.error(error.message)
  process.exit(1)
}

app.listen(PORT, () => {
  console.log(`[huby] API running on http://localhost:${PORT}`)
  console.log(`[huby] Health check: http://localhost:${PORT}/api/health`)
})
