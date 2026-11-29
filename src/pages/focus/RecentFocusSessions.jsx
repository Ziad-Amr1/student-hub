import { History, BookOpen, Clock, Trash2 } from 'lucide-react'
import Button from '../../components/ui/Button'
import { timeAgo } from '../../utils/date'

export default function RecentFocusSessions({ sessions = [], onClearHistory }) {
  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 text-center text-muted-foreground shadow-xs">
        <Clock className="w-6 h-6 mx-auto mb-2 text-muted-foreground/60" />
        <p className="text-body-small font-medium text-foreground">No sessions logged yet</p>
        <p className="text-caption text-muted-foreground mt-0.5">
          Complete your first focus block to start building your study log.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs">
      <div className="flex items-center justify-between border-b border-border pb-2.5">
        <h3 className="text-body-small font-bold text-foreground flex items-center gap-2">
          <History className="w-4 h-4 text-primary" />
          <span>Recent Focus Sprints</span>
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearHistory}
          className="text-caption text-muted-foreground hover:text-rose-500 h-7"
        >
          Clear
        </Button>
      </div>

      <div className="flex flex-col divide-y divide-border/60">
        {sessions.slice(0, 6).map((session, idx) => (
          <div key={session.id || idx} className="flex items-center justify-between py-2 text-caption">
            <div className="flex flex-col min-w-0">
              <span className="font-semibold text-foreground truncate">
                {session.title || 'General Study Session'}
              </span>
              {session.learningTitle && (
                <span className="text-[11px] text-muted-foreground font-mono truncate">
                  Course: {session.learningTitle}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0 font-mono text-muted-foreground">
              <span className="font-semibold text-foreground bg-surface-muted px-2 py-0.5 rounded">
                +{session.durationMinutes}m
              </span>
              <span className="text-[11px]">{timeAgo(session.completedAt)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
