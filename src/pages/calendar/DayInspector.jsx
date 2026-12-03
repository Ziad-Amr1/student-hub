import { useState } from 'react'
import { Calendar, Check, Clock, Plus, ArrowRight, AlertCircle, Sparkles, Folder } from 'lucide-react'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import { parseDateKey, formatDateKey } from '../../utils/calendar'
import { cx } from '../../utils/cx'

export default function DayInspector({
  selectedDateKey,
  tasksForDay = [],
  overdueTasks = [],
  onToggleTaskComplete,
  onRescheduleTask,
  onOpenCreateForDay,
}) {
  const selectedDate = parseDateKey(selectedDateKey)
  const isToday = selectedDateKey === formatDateKey(new Date())

  const formattedDate = selectedDate
    ? selectedDate.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : selectedDateKey

  const completedCount = tasksForDay.filter((t) => t.status === 'done').length

  const handleBumpDay = (task, days) => {
    const current = parseDateKey(selectedDateKey) || new Date()
    const next = new Date(current.getTime() + days * 86_400_000)
    onRescheduleTask(task.id, formatDateKey(next))
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-xs">
      {/* Date Header */}
      <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-body font-bold text-foreground capitalize">
              {formattedDate}
            </h3>
            {isToday && (
              <Badge variant="neutral" className="text-[10px] font-bold">
                Today
              </Badge>
            )}
          </div>
          <p className="text-caption text-muted-foreground mt-0.5">
            {tasksForDay.length === 0
              ? 'No deadlines scheduled'
              : `${completedCount} of ${tasksForDay.length} completed`}
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => onOpenCreateForDay(selectedDateKey)}
          className="gap-1 text-caption font-semibold shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </Button>
      </div>

      {/* Overdue Warning Callout (if any exist) */}
      {overdueTasks.length > 0 && isToday && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-caption flex flex-col gap-2">
          <div className="flex items-center gap-1.5 font-bold text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{overdueTasks.length} Overdue Task{overdueTasks.length > 1 ? 's' : ''}</span>
          </div>
          <div className="flex flex-col gap-1.5 ps-5">
            {overdueTasks.slice(0, 3).map((t) => (
              <div key={t.id} className="flex items-center justify-between text-[11px] gap-2">
                <span className="truncate text-foreground font-medium">{t.title}</span>
                <button
                  type="button"
                  onClick={() => onRescheduleTask(t.id, formatDateKey(new Date()))}
                  className="text-rose-600 dark:text-rose-400 hover:underline font-bold shrink-0 cursor-pointer"
                >
                  Move to today
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Task List for Selected Day */}
      <div className="flex flex-col gap-2">
        {tasksForDay.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
            <Calendar className="w-8 h-8 stroke-1 text-muted-foreground/60 mb-2" />
            <p className="text-body-small font-medium text-foreground">Clear schedule</p>
            <p className="text-caption text-muted-foreground max-w-[200px]">
              No tasks due on this day. Use the Add button to schedule study work or assignments.
            </p>
          </div>
        ) : (
          tasksForDay.map((task) => {
            const isDone = task.status === 'done'
            return (
              <div
                key={task.id}
                className={cx(
                  'flex flex-col gap-2 rounded-lg border p-2.5 transition-all',
                  isDone
                    ? 'border-border/50 bg-surface-muted/30 opacity-70'
                    : 'border-border bg-surface hover:border-primary/50'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleTaskComplete(task)}
                      className={cx(
                        'mt-0.5 w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 transition-colors cursor-pointer',
                        isDone
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-border hover:border-primary'
                      )}
                      aria-label={isDone ? 'Mark unstarted' : 'Mark done'}
                    >
                      {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                    <div className="flex flex-col min-w-0">
                      <span
                        className={cx(
                          'text-body-small font-medium text-foreground break-words',
                          isDone && 'line-through text-muted-foreground'
                        )}
                      >
                        {task.title}
                      </span>
                      {task.category && (
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-mono mt-0.5">
                          <Folder className="w-3 h-3 shrink-0" />
                          <span className="truncate">{task.category}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={cx(
                      'text-[10px] font-mono uppercase font-bold px-1.5 py-0.5 rounded-sm border shrink-0',
                      task.priority === 'high'
                        ? 'border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/10'
                        : task.priority === 'medium'
                          ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10'
                          : 'border-blue-500/30 text-blue-600 dark:text-blue-400 bg-blue-500/10'
                    )}
                  >
                    {task.priority}
                  </span>
                </div>

                {/* Quick Reschedule Pill Buttons */}
                {!isDone && (
                  <div className="flex items-center gap-1.5 pt-1 border-t border-border/50 text-[11px] font-mono text-muted-foreground">
                    <span>Postpone:</span>
                    <button
                      type="button"
                      onClick={() => handleBumpDay(task, 1)}
                      className="px-1.5 py-0.5 rounded hover:bg-surface-muted hover:text-foreground border border-border cursor-pointer transition-colors"
                      title="Postpone 1 day"
                    >
                      +1d
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBumpDay(task, 7)}
                      className="px-1.5 py-0.5 rounded hover:bg-surface-muted hover:text-foreground border border-border cursor-pointer transition-colors"
                      title="Postpone 1 week"
                    >
                      +1w
                    </button>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
