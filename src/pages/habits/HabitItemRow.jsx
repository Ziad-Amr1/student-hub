import { Check, Flame, Edit2, Trash2 } from 'lucide-react'
import { calculateStreak, isHabitCompletedOn, HABIT_CATEGORIES, getIsoDateKey } from '../../utils/habits'
import Badge from '../../components/ui/Badge'

export default function HabitItemRow({
  habit,
  last7Days,
  onToggleDate,
  onEdit,
  onDelete,
}) {
  const todayKey = getIsoDateKey()
  const isDoneToday = isHabitCompletedOn(habit, todayKey)
  const streak = calculateStreak(habit.completedDates)
  const cat = HABIT_CATEGORIES.find((c) => c.value === habit.category) || HABIT_CATEGORIES[0]

  return (
    <div className="group rounded-xl border border-border/80 bg-card p-4 transition-all duration-200 hover:border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      {/* Left: Checkmark & Title & Category */}
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onToggleDate(habit.id, todayKey)}
          className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 border ${
            isDoneToday
              ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
              : 'border-border/80 bg-muted/40 text-transparent hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-500/40'
          }`}
          title={isDoneToday ? 'Mark as incomplete for today' : 'Mark as completed today'}
          aria-label={isDoneToday ? 'Mark incomplete' : 'Mark complete'}
        >
          <Check className="h-5 w-5 stroke-[2.5]" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-sm font-medium tracking-tight ${
                isDoneToday ? 'line-through text-muted-foreground' : 'text-foreground'
              }`}
            >
              {habit.title}
            </span>
            <Badge variant="outline" className="text-[11px] capitalize border-border/60 text-muted-foreground">
              {cat.label}
            </Badge>
          </div>

          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 font-mono font-medium text-amber-600 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5 fill-current" />
                {streak} day streak
              </span>
            )}
            <span className="capitalize">{habit.frequency}</span>
          </div>
        </div>
      </div>

      {/* Right: Last 7 Days Mini-history & Actions */}
      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
        {/* 7-day dot matrix */}
        <div className="flex items-center gap-1.5">
          {last7Days.map((d) => {
            const completed = isHabitCompletedOn(habit, d.iso)
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => onToggleDate(habit.id, d.iso)}
                className={`flex flex-col items-center gap-1 p-1 rounded-md transition-colors ${
                  d.isToday ? 'bg-muted/70 font-semibold' : 'hover:bg-muted/40'
                }`}
                title={`${d.dayName} (${d.iso}): ${completed ? 'Completed' : 'Not completed'}`}
              >
                <span className="text-[10px] text-muted-foreground">{d.dayName[0]}</span>
                <span
                  className={`h-4 w-4 rounded-full flex items-center justify-center transition-all ${
                    completed
                      ? 'bg-emerald-500 text-white'
                      : 'bg-muted/80 text-transparent border border-border/60'
                  }`}
                >
                  {completed && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                </span>
              </button>
            )
          })}
        </div>

        {/* Edit & Delete actions */}
        <div className="flex items-center gap-1 pl-2 border-l border-border/50 opacity-80 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onEdit(habit)}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Edit habit"
            aria-label="Edit habit"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(habit.id)}
            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            title="Delete habit"
            aria-label="Delete habit"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
