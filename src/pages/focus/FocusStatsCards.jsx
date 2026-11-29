import { Clock, CheckCircle2, Flame, Trophy } from 'lucide-react'

export default function FocusStatsCards({ stats }) {
  const cards = [
    {
      label: "Today's Focus Time",
      value: `${stats.todayHours} hrs`,
      subtext: `${stats.todayMinutes} mins focused`,
      Icon: Clock,
      color: 'text-primary',
    },
    {
      label: 'Sessions Today',
      value: `${stats.todaySessions}`,
      subtext: stats.todaySessions >= 4 ? 'Goal achieved!' : `${4 - stats.todaySessions} more to target (4)`,
      Icon: CheckCircle2,
      color: 'text-emerald-500',
    },
    {
      label: 'All-Time Study Focus',
      value: `${stats.allTimeHours} hrs`,
      subtext: `${stats.totalSessionsCount} total study sessions`,
      Icon: Trophy,
      color: 'text-amber-500',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {cards.map((c) => (
        <div key={c.label} className="flex flex-col gap-1 rounded-xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-caption font-semibold text-muted-foreground">{c.label}</span>
            <c.Icon className={`w-4 h-4 ${c.color}`} />
          </div>
          <span className="text-2xl font-mono font-bold text-foreground mt-1">{c.value}</span>
          <span className="text-caption text-muted-foreground">{c.subtext}</span>
        </div>
      ))}
    </div>
  )
}
