import { Calendar, Clock, BookOpen, AlertCircle } from 'lucide-react'
import { getUpcomingClassesToday, timeToMinutes, formatTimeRange } from '../../utils/schedule'

export default function ScheduleSummaryBar({ classes }) {
  const upcoming = getUpcomingClassesToday(classes)
  const nextClass = upcoming[0]

  // Calculate total weekly hours
  const totalMinutes = classes.reduce((acc, c) => {
    const diff = timeToMinutes(c.endTime) - timeToMinutes(c.startTime)
    return acc + Math.max(0, diff)
  }, 0)
  const weeklyHours = (totalMinutes / 60).toFixed(1)

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {/* Next Class Today */}
      <div className="rounded-xl border border-border bg-surface p-3.5 flex items-center gap-3 shadow-xs">
        <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Clock className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Next Session
          </span>
          {nextClass ? (
            <div>
              <p className="font-semibold text-xs text-foreground truncate">{nextClass.title}</p>
              <p className="text-[11px] text-muted-foreground truncate">
                {formatTimeRange(nextClass.startTime, nextClass.endTime)} • {nextClass.location || 'Online'}
              </p>
            </div>
          ) : (
            <p className="text-xs text-foreground font-medium">Done for today</p>
          )}
        </div>
      </div>

      {/* Total Sessions */}
      <div className="rounded-xl border border-border bg-surface p-3.5 flex items-center gap-3 shadow-xs">
        <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <Calendar className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Total Sessions
          </span>
          <p className="text-sm font-semibold text-foreground">
            {classes.length} <span className="text-xs font-normal text-muted-foreground">classes / week</span>
          </p>
        </div>
      </div>

      {/* Weekly Hours */}
      <div className="rounded-xl border border-border bg-surface p-3.5 flex items-center gap-3 shadow-xs">
        <div className="h-9 w-9 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
          <BookOpen className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Class Hours
          </span>
          <p className="text-sm font-semibold text-foreground">
            {weeklyHours} <span className="text-xs font-normal text-muted-foreground">scheduled hrs/wk</span>
          </p>
        </div>
      </div>
    </div>
  )
}
