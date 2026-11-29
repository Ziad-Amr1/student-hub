import { useState } from 'react'
import { Calendar, Check, AlertCircle, ChevronDown, ChevronRight, Folder } from 'lucide-react'
import Button from '../../components/ui/Button'
import { parseDateKey, formatDateKey } from '../../utils/calendar'
import { cx } from '../../utils/cx'

export default function AgendaView({
  tasksByDate = {},
  overdueTasks = [],
  undatedTasks = [],
  onToggleTaskComplete,
  onRescheduleTask,
  onOpenCreateForDay,
}) {
  const [showUndated, setShowUndated] = useState(false)
  const todayKey = formatDateKey(new Date())

  // Sort active date keys
  const sortedDates = Object.keys(tasksByDate).sort()

  return (
    <div className="flex flex-col gap-6">
      {/* Overdue Section */}
      {overdueTasks.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
          <div className="flex items-center gap-2 font-bold text-body-small text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-4 h-4" />
            <span>Overdue ({overdueTasks.length})</span>
          </div>

          <div className="flex flex-col gap-2 divide-y divide-rose-500/10">
            {overdueTasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleTaskComplete(task)}
                    className="w-4 h-4 rounded-xs border border-rose-500/40 hover:border-rose-500 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    {task.status === 'done' && <Check className="w-3 h-3 text-rose-500 stroke-[3]" />}
                  </button>
                  <span className="text-body-small font-medium text-foreground truncate">{task.title}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-caption font-mono text-rose-500">{task.dueDate}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onRescheduleTask(task.id, todayKey)}
                    className="h-7 text-[11px] px-2"
                  >
                    Move to Today
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chronological Agenda Days */}
      <div className="flex flex-col gap-4">
        {sortedDates.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-12 text-center text-muted-foreground">
            <Calendar className="w-10 h-10 stroke-1 mx-auto mb-3 text-muted-foreground/50" />
            <p className="text-body font-semibold text-foreground">No scheduled tasks</p>
            <p className="text-caption text-muted-foreground mt-1 max-w-sm mx-auto">
              There are no tasks with deadlines matching your filters.
            </p>
          </div>
        ) : (
          sortedDates.map((dateKey) => {
            const date = parseDateKey(dateKey)
            const isToday = dateKey === todayKey
            const tasks = tasksByDate[dateKey] || []
            const formatted = date
              ? date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
              : dateKey

            return (
              <div key={dateKey} className="rounded-xl border border-border bg-surface overflow-hidden shadow-xs">
                {/* Day Header */}
                <div className="flex items-center justify-between bg-surface-muted/50 px-4 py-2.5 border-b border-border">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-body-small text-foreground">{formatted}</span>
                    {isToday && (
                      <span className="text-[10px] font-bold uppercase font-mono px-1.5 py-0.2 rounded bg-primary text-primary-foreground">
                        Today
                      </span>
                    )}
                  </div>
                  <span className="text-caption font-mono text-muted-foreground">
                    {tasks.length} item{tasks.length > 1 ? 's' : ''}
                  </span>
                </div>

                {/* Day Tasks List */}
                <div className="flex flex-col divide-y divide-border/60 p-2">
                  {tasks.map((task) => {
                    const isDone = task.status === 'done'
                    return (
                      <div key={task.id} className="flex items-center justify-between gap-3 p-2 hover:bg-surface-muted/40 rounded-lg transition-colors">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => onToggleTaskComplete(task)}
                            className={cx(
                              'w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 transition-colors cursor-pointer',
                              isDone ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-border hover:border-primary'
                            )}
                          >
                            {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>
                          <div className="flex flex-col min-w-0">
                            <span className={cx('text-body-small font-medium text-foreground truncate', isDone && 'line-through text-muted-foreground')}>
                              {task.title}
                            </span>
                            {task.category && (
                              <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-mono">
                                <Folder className="w-3 h-3 shrink-0" />
                                <span>{task.category}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={cx(
                              'text-[10px] font-mono uppercase font-bold px-1.5 py-0.2 rounded border',
                              task.priority === 'high'
                                ? 'border-rose-500/30 text-rose-500 bg-rose-500/10'
                                : task.priority === 'medium'
                                  ? 'border-amber-500/30 text-amber-500 bg-amber-500/10'
                                  : 'border-blue-500/30 text-blue-500 bg-blue-500/10'
                            )}
                          >
                            {task.priority}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Undated Backlog Drawer */}
      {undatedTasks.length > 0 && (
        <div className="rounded-xl border border-border bg-surface p-4">
          <button
            type="button"
            onClick={() => setShowUndated(!showUndated)}
            className="w-full flex items-center justify-between text-body-small font-bold text-foreground cursor-pointer"
          >
            <div className="flex items-center gap-2">
              {showUndated ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              <span>Unscheduled Backlog ({undatedTasks.length})</span>
            </div>
            <span className="text-caption text-muted-foreground font-normal">Click to assign dates</span>
          </button>

          {showUndated && (
            <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-border">
              {undatedTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-3 text-caption p-2 rounded-lg bg-surface-muted/50">
                  <span className="text-foreground font-medium truncate">{task.title}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onRescheduleTask(task.id, todayKey)}
                    className="h-7 text-[11px] px-2 shrink-0"
                  >
                    Schedule for Today
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
