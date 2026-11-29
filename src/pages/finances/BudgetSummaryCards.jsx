import { DollarSign, TrendingDown, TrendingUp, Wallet, Settings } from 'lucide-react'
import { formatCurrency } from '../../utils/finances'
import ProgressBar from '../../components/ui/ProgressBar'

export default function BudgetSummaryCards({ summary, onEditBudget }) {
  const {
    monthlyBudgetLimit,
    monthlyExpenses,
    monthlyIncome,
    remainingMonthlyBudget,
    budgetUsagePercent,
    netBalance,
  } = summary

  const isOverBudget = monthlyExpenses > monthlyBudgetLimit

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {/* Monthly Budget Card */}
      <div className="rounded-xl border border-border/80 bg-card p-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Monthly Budget
          </span>
          <button
            type="button"
            onClick={onEditBudget}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Adjust monthly budget limit"
            aria-label="Adjust monthly budget"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
            {formatCurrency(remainingMonthlyBudget)}
          </span>
          <span className="text-xs text-muted-foreground">left</span>
        </div>
        <div className="mt-2.5">
          <ProgressBar
            value={budgetUsagePercent}
            max={100}
            className={`h-1.5 ${isOverBudget ? '[&>div]:bg-destructive' : ''}`}
            aria-label="Monthly budget usage percentage"
          />
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {formatCurrency(monthlyExpenses)} of {formatCurrency(monthlyBudgetLimit)} ({budgetUsagePercent}%)
        </p>
      </div>

      {/* Monthly Expenses */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
          <TrendingDown className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            This Month&apos;s Spend
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-bold tracking-tight text-foreground font-mono">
              {formatCurrency(monthlyExpenses)}
            </span>
          </div>
        </div>
      </div>

      {/* Monthly Income */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <TrendingUp className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            This Month&apos;s Inflow
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-bold tracking-tight text-foreground font-mono">
              {formatCurrency(monthlyIncome)}
            </span>
          </div>
        </div>
      </div>

      {/* Net Balance */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Wallet className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Total Net Balance
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span
              className={`text-2xl font-bold tracking-tight font-mono ${
                netBalance >= 0 ? 'text-foreground' : 'text-destructive'
              }`}
            >
              {formatCurrency(netBalance)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
