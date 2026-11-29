import { EXPENSE_CATEGORIES, formatCurrency } from '../../utils/finances'

export default function CategoryBreakdown({ categoryExpenses, totalExpenses }) {
  const entries = EXPENSE_CATEGORIES.map((cat) => {
    const amount = categoryExpenses[cat.value] || 0
    const percent = totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0
    return {
      ...cat,
      amount,
      percent,
    }
  }).filter((item) => item.amount > 0)

  if (entries.length === 0) return null

  return (
    <div className="rounded-xl border border-border/80 bg-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider">
          Expenses by Category (This Month)
        </h4>
        <span className="text-xs text-muted-foreground font-mono">
          Total: {formatCurrency(totalExpenses)}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
        {entries.map((item) => (
          <div key={item.value} className="p-2.5 rounded-lg border border-border/60 bg-muted/30 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground truncate">{item.label}</span>
              <span className="font-mono text-muted-foreground">{item.percent}%</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-semibold text-foreground">{formatCurrency(item.amount)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
