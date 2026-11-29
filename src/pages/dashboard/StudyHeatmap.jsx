import { useMemo } from 'react'
import { Activity, Flame } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card'
import { useTasks } from '../../hooks/useTasks'
import { useNotes } from '../../hooks/useNotes'
import { useLearning } from '../../hooks/useLearning'
import { cx } from '../../utils/cx'

export default function StudyHeatmap({ className }) {
  const { tasks } = useTasks()
  const { notes } = useNotes()
  const { learning } = useLearning()

  // Generate date matrix for the past 14 weeks (98 days)
  const { days, totalCount, activeStreak } = useMemo(() => {
    const activityMap = new Map()

    const recordActivity = (dateStr) => {
      if (!dateStr) return
      const d = new Date(dateStr)
      if (Number.isNaN(d.getTime())) return
      const key = d.toISOString().split('T')[0]
      activityMap.set(key, (activityMap.get(key) || 0) + 1)
    }

    tasks.forEach((t) => {
      if (t.status === 'done') recordActivity(t.updatedAt || t.createdAt)
      else recordActivity(t.createdAt)
    })
    notes.forEach((n) => recordActivity(n.updatedAt || n.createdAt))
    learning.forEach((l) => recordActivity(l.updatedAt || l.createdAt))

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const resultDays = []
    const totalDays = 14 * 7 // 14 weeks

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      const key = d.toISOString().split('T')[0]
      const count = activityMap.get(key) || 0
      resultDays.push({
        date: d,
        dateKey: key,
        count,
      })
    }

    // Calculate current streak
    let streak = 0
    for (let i = resultDays.length - 1; i >= 0; i--) {
      if (resultDays[i].count > 0) {
        streak++
      } else {
        // If today has 0, streak can still be alive from yesterday
        if (i === resultDays.length - 1) continue
        break
      }
    }

    const total = Array.from(activityMap.values()).reduce((a, b) => a + b, 0)

    return { days: resultDays, totalCount: total, activeStreak: streak }
  }, [tasks, notes, learning])

  const getColor = (count) => {
    if (count === 0) return 'bg-surface-muted/60 border-border/40'
    if (count <= 2) return 'bg-emerald-500/30 border-emerald-500/40 text-transparent'
    if (count <= 4) return 'bg-emerald-500/60 border-emerald-500/70 text-transparent'
    return 'bg-emerald-500 border-emerald-600 text-transparent shadow-[0_0_8px_rgba(16,185,129,0.3)]'
  }

  return (
    <Card className={cx('flex flex-col p-4', className)} aria-label="Study activity heatmap">
      <CardHeader className="p-0 pb-3 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-body-base font-semibold flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            Study Consistency Heatmap
          </CardTitle>
          <CardDescription className="text-caption">
            Visual record of your daily tasks, notes, and study sessions.
          </CardDescription>
        </div>
        <div className="flex items-center gap-3 font-mono text-caption">
          <div className="flex items-center gap-1 text-amber-500 font-bold">
            <Flame className="h-3.5 w-3.5 fill-amber-500/20" />
            <span>{activeStreak}d streak</span>
          </div>
          <span className="text-muted-foreground">•</span>
          <span className="text-muted-foreground">{totalCount} total events</span>
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        <div className="inline-grid grid-rows-7 grid-flow-col gap-1.5 py-1">
          {days.map((day) => (
            <div
              key={day.dateKey}
              title={`${day.dateKey}: ${day.count} activity event${day.count === 1 ? '' : 's'}`}
              className={cx(
                'h-3.5 w-3.5 rounded-xs border transition-colors duration-150 cursor-pointer',
                getColor(day.count)
              )}
            />
          ))}
        </div>
        <div className="flex items-center justify-end gap-1.5 pt-2 text-[10px] text-muted-foreground font-mono">
          <span>Less</span>
          <div className="h-2.5 w-2.5 rounded-xs bg-surface-muted/60 border border-border/40" />
          <div className="h-2.5 w-2.5 rounded-xs bg-emerald-500/30 border border-emerald-500/40" />
          <div className="h-2.5 w-2.5 rounded-xs bg-emerald-500/60 border border-emerald-500/70" />
          <div className="h-2.5 w-2.5 rounded-xs bg-emerald-500 border border-emerald-600" />
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  )
}
