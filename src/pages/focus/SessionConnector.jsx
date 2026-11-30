import { BookOpen } from 'lucide-react'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../../components/ui/Select'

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
          <label className="block text-caption font-semibold text-foreground mb-1.5">
            Focusing on Task:
          </label>
          <Select
            value={selectedTaskId || '__none__'}
            onValueChange={(val) => onSelectTaskId(val === '__none__' ? null : val)}
          >
            <SelectTrigger className="w-full h-10 px-3 bg-surface border-input text-foreground">
              <SelectValue placeholder="Select a task..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">(None - general study)</SelectItem>
              {activeTasks.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.title} {t.category ? `[${t.category}]` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Learning Space Connector */}
        <div>
          <label className="block text-caption font-semibold text-foreground mb-1.5">
            Learning Course / Space:
          </label>
          <Select
            value={selectedLearningId || '__none__'}
            onValueChange={(val) => onSelectLearningId(val === '__none__' ? null : val)}
          >
            <SelectTrigger className="w-full h-10 px-3 bg-surface border-input text-foreground">
              <SelectValue placeholder="Select course..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">(None - untracked)</SelectItem>
              {learning.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.title} ({l.category})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
