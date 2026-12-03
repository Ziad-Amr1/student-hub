import { Plus } from 'lucide-react'
import { DAYS_OF_WEEK, getDayKeyFromDate } from '../../utils/schedule'
import ClassCard from './ClassCard'
import Button from '../../components/ui/Button'

export default function WeeklyMatrix({
  groupedClasses,
  learningCourses,
  onEditClass,
  onDeleteClass,
  onAddForDay,
  showWeekends = false,
}) {
  const currentDayKey = getDayKeyFromDate()
  const visibleDays = showWeekends
    ? DAYS_OF_WEEK
    : DAYS_OF_WEEK.filter((d) => d.key !== 'saturday' && d.key !== 'sunday')

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
      {visibleDays.map((day) => {
        const classes = groupedClasses[day.key] || []
        const isToday = day.key === currentDayKey

        return (
          <div
            key={day.key}
            className={`flex flex-col rounded-xl border bg-surface transition-colors p-3 min-h-[380px] ${
              isToday ? 'border-primary/50 shadow-xs ring-1 ring-primary/20' : 'border-border/70'
            }`}
          >
            {/* Day Header */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2.5 mb-2.5 border-b border-border/50">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-foreground">{day.label}</span>
                {isToday && (
                  <span className="px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase rounded-md bg-primary/10 text-primary">
                    Today
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground font-mono font-medium whitespace-nowrap shrink-0">
                {classes.length} {classes.length === 1 ? 'class' : 'classes'}
              </span>
            </div>

            {/* Class Cards List */}
            <div className="flex-1 space-y-2.5">
              {classes.length === 0 ? (
                <div className="h-32 flex flex-col items-center justify-center text-center p-3 border border-dashed border-border/60 rounded-lg text-muted-foreground">
                  <p className="text-xs">No classes scheduled</p>
                  <button
                    type="button"
                    onClick={() => onAddForDay(day.key)}
                    className="mt-2 text-xs font-medium text-primary hover:underline"
                  >
                    + Add class
                  </button>
                </div>
              ) : (
                classes.map((cls) => (
                  <ClassCard
                    key={cls.id}
                    cls={cls}
                    learningCourses={learningCourses}
                    onEdit={onEditClass}
                    onDelete={onDeleteClass}
                  />
                ))
              )}
            </div>

            {/* Add class bottom quick button */}
            {classes.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-border/40">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onAddForDay(day.key)}
                  className="w-full text-xs text-muted-foreground hover:text-foreground h-8"
                >
                  <Plus className="h-3.5 w-3.5 me-1" />
                  Add Class
                </Button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
