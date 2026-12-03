import { useState } from 'react'
import { DAYS_OF_WEEK, getDayKeyFromDate } from '../../utils/schedule'
import ClassCard from './ClassCard'
import Button from '../../components/ui/Button'
import { Plus } from 'lucide-react'

export default function DayListView({
  groupedClasses,
  learningCourses,
  onEditClass,
  onDeleteClass,
  onAddForDay,
}) {
  const currentDayKey = getDayKeyFromDate()
  const [selectedDay, setSelectedDay] = useState(currentDayKey)

  const activeDay = DAYS_OF_WEEK.find((d) => d.key === selectedDay) || DAYS_OF_WEEK[0]
  const classes = groupedClasses[selectedDay] || []

  return (
    <div className="space-y-4">
      {/* Day selector pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
        {DAYS_OF_WEEK.map((d) => {
          const isSelected = d.key === selectedDay
          const isToday = d.key === currentDayKey
          const count = groupedClasses[d.key]?.length || 0

          return (
            <button
              key={d.key}
              type="button"
              onClick={() => setSelectedDay(d.key)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                isSelected
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <span>{d.label}</span>
              {isToday && (
                <span
                  className={`text-[10px] px-1 py-0.2 rounded font-normal ${
                    isSelected ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-primary/10 text-primary'
                  }`}
                >
                  Today
                </span>
              )}
              {count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isSelected ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-surface text-muted-foreground border border-border/40'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Selected Day Agenda Header & List */}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-border/60">
          <div>
            <h3 className="font-semibold text-base text-foreground">{activeDay.label}&apos;s Schedule</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {classes.length} {classes.length === 1 ? 'session' : 'sessions'} scheduled
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => onAddForDay(selectedDay)}>
            <Plus className="h-3.5 w-3.5 me-1" />
            Add Class
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {classes.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <p className="text-sm">No classes scheduled for {activeDay.label}.</p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-3 text-primary hover:underline"
                onClick={() => onAddForDay(selectedDay)}
              >
                + Schedule a lecture or lab
              </Button>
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
      </div>
    </div>
  )
}
