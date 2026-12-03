import { Check, Star } from 'lucide-react'
import { WEEKDAYS, getMonthGrid, formatDateKey } from '../../utils/calendar'
import { cx } from '../../utils/cx'

const PRIORITY_DOT = {
  high: 'bg-rose-500',
  medium: 'bg-amber-500',
  low: 'bg-blue-400',
}

export default function MonthGrid({
  currentYear,
  currentMonth,
  tasksByDate = {},
  selectedDateKey,
  onSelectDate,
  onToggleTaskComplete,
}) {
  const gridDays = getMonthGrid(currentYear, currentMonth)

  return (
    <div className="flex flex-col rounded-xl border border-border bg-surface overflow-hidden shadow-xs">
      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-border bg-surface-muted/50 text-caption font-semibold text-muted-foreground text-center py-2">
        {WEEKDAYS.map((day) => (
          <div key={day} className="tracking-wider uppercase">
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-border/60">
        {gridDays.map((cell) => {
          const dateTasks = tasksByDate[cell.dateKey] || []
          const isSelected = selectedDateKey === cell.dateKey
          const hasIncomplete = dateTasks.some((t) => t.status !== 'done' && t.status !== 'cancelled')

          return (
            <div
              key={cell.dateKey}
              onClick={() => onSelectDate(cell.dateKey)}
              className={cx(
                'min-h-[90px] sm:min-h-[110px] p-1.5 sm:p-2 flex flex-col justify-between transition-colors cursor-pointer select-none',
                cell.isCurrentMonth ? 'bg-surface hover:bg-surface-muted/60' : 'bg-surface-muted/20 text-muted-foreground/40',
                isSelected && 'ring-2 ring-primary/80 ring-inset bg-surface-muted/40',
                cell.isToday && 'font-bold'
              )}
            >
              {/* Day Number Header */}
              <div className="flex items-center justify-between mb-1">
                <span
                  className={cx(
                    'inline-flex items-center justify-center w-6 h-6 rounded-full text-caption font-semibold',
                    cell.isToday
                      ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                      : cell.isCurrentMonth
                        ? 'text-foreground'
                        : 'text-muted-foreground/50'
                  )}
                >
                  {cell.dayNumber}
                </span>

                {/* Status Dot / Count badge */}
                {dateTasks.length > 0 && (
                  <span
                    className={cx(
                      'text-[10px] font-mono px-1.5 py-0.2 rounded-full font-semibold',
                      hasIncomplete
                        ? 'bg-primary/10 text-primary border border-primary/20'
                        : 'bg-surface-muted text-muted-foreground'
                    )}
                  >
                    {dateTasks.length}
                  </span>
                )}
              </div>

              {/* Task Items (Max 2-3 previews) */}
              <div className="flex-1 flex flex-col gap-1 overflow-hidden">
                {dateTasks.slice(0, 3).map((task) => {
                  const isDone = task.status === 'done'
                  const dotColor = PRIORITY_DOT[task.priority] || PRIORITY_DOT.medium

                  return (
                    <div
                      key={task.id}
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectDate(cell.dateKey)
                      }}
                      className={cx(
                        'group flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium leading-tight truncate border transition-colors',
                        isDone
                          ? 'bg-surface-muted/40 text-muted-foreground line-through border-transparent'
                          : 'bg-surface-muted text-foreground border-border/80 hover:border-primary/50'
                      )}
                      title={`${task.title} (${task.priority} priority)`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onToggleTaskComplete(task)
                        }}
                        className={cx(
                          'w-3 h-3 rounded-xs border flex items-center justify-center shrink-0 transition-colors cursor-pointer',
                          isDone ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-border group-hover:border-primary'
                        )}
                        aria-label={isDone ? 'Mark unstarted' : 'Mark done'}
                      >
                        {isDone && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </button>

                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
                      <span className="truncate">{task.title}</span>
                    </div>
                  )
                })}

                {dateTasks.length > 3 && (
                  <span className="text-[10px] font-mono font-medium text-muted-foreground ps-1">
                    +{dateTasks.length - 3} more
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
