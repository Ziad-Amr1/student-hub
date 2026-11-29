import { BookOpen, CheckSquare, Sparkles, Folder } from 'lucide-react'

export default function SessionConnector({
  tasks = [],
  learning = [],
  selectedTaskId,
  onSelectTaskId,
  selectedLearningId,
  onSelectLearningId,
  autoLogHours,
  onToggleAutoLogHours,
  sessionMinutes,
}) {
  const activeTasks = tasks.filter((t) => t.status !== 'done' && t.status !== 'cancelled')

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-xs">
      <div>
        <h3 className="text-body-small font-bold text-foreground flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-primary" />
          <span>Connect to Context</span>
        </h3>
        <p className="text-caption text-muted-foreground mt-0.5">
          Link this study session to your tasks or courses to log real progress.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Task Connector */}
        <div>
          <label className="block text-caption font-semibold text-foreground mb-1">
            Focusing on Task:
          </label>
          <select
            value={selectedTaskId || ''}
            onChange={(e) => onSelectTaskId(e.target.value || null)}
            className="w-full h-9 px-2.5 rounded-lg border border-input bg-surface text-caption text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">(None - general study)</option>
            {activeTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} {t.category ? `[${t.category}]` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Learning Space Connector */}
        <div>
          <label className="block text-caption font-semibold text-foreground mb-1">
            Learning Course / Space:
          </label>
          <select
            value={selectedLearningId || ''}
            onChange={(e) => onSelectLearningId(e.target.value || null)}
            className="w-full h-9 px-2.5 rounded-lg border border-input bg-surface text-caption text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">(None - untracked)</option>
            {learning.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title} ({l.category})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Auto-Log Checkbox */}
      {selectedLearningId && (
        <label className="flex items-center gap-2 pt-1 text-caption text-foreground font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={autoLogHours}
            onChange={(e) => onToggleAutoLogHours(e.target.checked)}
            className="rounded border-border text-primary focus:ring-primary w-4 h-4"
          />
          <span>
            Automatically advance learning hours when timer completes (+{(sessionMinutes / 60).toFixed(1)} hrs)
          </span>
        </label>
      )}
    </div>
  )
}
