import { CheckCircle2, Flame, Sparkles, Target } from 'lucide-react'
import ProgressBar from '../../components/ui/ProgressBar'

export default function HabitsOverview({ summary }) {
  const { total, completedToday, percentToday, bestStreak, totalCompletions } = summary

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {/* Today's Progress */}
      <div className="rounded-xl border border-border/80 bg-card p-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Today&apos;s Progress
          </span>
          <span className="font-mono text-xs font-semibold text-foreground">
            {completedToday} / {total}
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
            {percentToday}%
          </span>
          <span className="text-xs text-muted-foreground">completed</span>
        </div>
        <div className="mt-2.5">
          <ProgressBar value={percentToday} max={100} className="h-1.5" aria-label="Today's habit completion" />
        </div>
      </div>

      {/* Best Streak */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
          <Flame className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Best Streak
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-bold tracking-tight text-foreground font-mono">
              {bestStreak}
            </span>
            <span className="text-xs text-muted-foreground">consecutive days</span>
          </div>
        </div>
      </div>

      {/* Total Check-ins */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Total Check-ins
          </span>
          <p className="text-sm font-semibold text-foreground mt-0.5">
            {totalCompletions} <span className="text-xs font-normal text-muted-foreground">sessions logged</span>
          </p>
        </div>
      </div>

      {/* Active Habits */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Target className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Routines Tracked
          </span>
          <p className="text-sm font-semibold text-foreground mt-0.5">
            {total} <span className="text-xs font-normal text-muted-foreground">daily habits</span>
          </p>
        </div>
      </div>
    </div>
  )
}
