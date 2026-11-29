import { useState, useMemo } from 'react'
import { Plus, Search, DollarSign, ArrowDownRight, ArrowUpRight, Edit2, Trash2, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Badge from '../components/ui/Badge'
import BudgetSummaryCards from './finances/BudgetSummaryCards'
import CategoryBreakdown from './finances/CategoryBreakdown'
import AddTransactionDialog from './finances/AddTransactionDialog'
import SetBudgetDialog from './finances/SetBudgetDialog'
import { useLearning } from '../hooks/useLearning'
import {
  DEFAULT_BUDGET,
  DEFAULT_TRANSACTIONS,
  calculateFinancialSummary,
  sortTransactionsDesc,
  formatCurrency,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '../utils/finances'

const STORAGE_KEY_TX = 'student-hub:finances'
const STORAGE_KEY_BUDGET = 'student-hub:monthly-budget'

export default function Finances() {
  const { learning } = useLearning()

  const [budgetLimit, setBudgetLimit] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BUDGET)
      return saved ? parseFloat(saved) : DEFAULT_BUDGET
    } catch {
      return DEFAULT_BUDGET
    }
  })

  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TX)
      return saved ? JSON.parse(saved) : DEFAULT_TRANSACTIONS
    } catch {
      return DEFAULT_TRANSACTIONS
    }
  })

  const [filterType, setFilterType] = useState('all') // 'all' | 'expense' | 'income'
  const [searchQuery, setSearchQuery] = useState('')
  const [isTxDialogOpen, setIsTxDialogOpen] = useState(false)
  const [editingTx, setEditingTx] = useState(null)
  const [isBudgetDialogOpen, setIsBudgetDialogOpen] = useState(false)

  const persistTransactions = (updated) => {
    setTransactions(updated)
    try {
      localStorage.setItem(STORAGE_KEY_TX, JSON.stringify(updated))
    } catch {
      // ignore
    }
  }

  const persistBudgetLimit = (limit) => {
    setBudgetLimit(limit)
    try {
      localStorage.setItem(STORAGE_KEY_BUDGET, String(limit))
    } catch {
      // ignore
    }
  }

  const handleSaveTransaction = (txData) => {
    if (editingTx) {
      const next = transactions.map((t) => (t.id === txData.id ? txData : t))
      persistTransactions(next)
    } else {
      const next = [txData, ...transactions]
      persistTransactions(next)
    }
  }

  const handleDeleteTransaction = (id) => {
    if (window.confirm('Delete this transaction?')) {
      const next = transactions.filter((t) => t.id !== id)
      persistTransactions(next)
    }
  }

  const summary = useMemo(
    () => calculateFinancialSummary(transactions, budgetLimit),
    [transactions, budgetLimit]
  )

  const filteredTransactions = useMemo(() => {
    let list = sortTransactionsDesc(transactions)
    if (filterType !== 'all') {
      list = list.filter((t) => t.type === filterType)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter((t) => t.title.toLowerCase().includes(q))
    }
    return list
  }, [transactions, filterType, searchQuery])

  const getCategoryLabel = (catValue, type) => {
    const pool = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
    const match = pool.find((c) => c.value === catValue)
    return match ? match.label : catValue
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Budget & Expenses"
        description="Track academic expenditures, book purchases, and monitor your monthly allowance."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditingTx(null)
              setIsTxDialogOpen(true)
            }}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Transaction
          </Button>
        }
      />

      {/* Summary Metrics Cards */}
      <BudgetSummaryCards
        summary={summary}
        onEditBudget={() => setIsBudgetDialogOpen(true)}
      />

      {/* Monthly Category Breakdown */}
      <CategoryBreakdown
        categoryExpenses={summary.categoryExpenses}
        totalExpenses={summary.monthlyExpenses}
      />

      {/* Transactions Section & Filter Toolbar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Type filters */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterType === 'all'
                  ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              All Records ({transactions.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('expense')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterType === 'expense'
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              Expenses
            </button>
            <button
              type="button"
              onClick={() => setFilterType('income')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterType === 'income'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              Income & Stipends
            </button>
          </div>

          {/* Search bar */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search transactions..."
              className="pl-8 text-xs h-8"
            />
          </div>
        </div>

        {/* Transactions Table / List */}
        <div className="rounded-xl border border-border/80 bg-card overflow-hidden">
          {filteredTransactions.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              <DollarSign className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No transactions match your search or filter.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {filteredTransactions.map((tx) => {
                const isExpense = tx.type === 'expense'
                const linkedCourse = tx.learningId ? learning.find((c) => c.id === tx.learningId) : null

                return (
                  <div
                    key={tx.id}
                    className="p-3.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isExpense
                            ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                            : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isExpense ? (
                          <ArrowDownRight className="h-5 w-5" />
                        ) : (
                          <ArrowUpRight className="h-5 w-5" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm text-foreground truncate">
                            {tx.title}
                          </span>
                          <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/60">
                            {getCategoryLabel(tx.category, tx.type)}
                          </Badge>
                          {linkedCourse && (
                            <Link
                              to="/learning"
                              className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                            >
                              <span>{linkedCourse.title}</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{tx.date}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono font-semibold text-sm ${
                          isExpense ? 'text-foreground' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isExpense ? '-' : '+'}
                        {formatCurrency(tx.amount)}
                      </span>

                      <div className="flex items-center gap-1 pl-2 border-l border-border/50">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTx(tx)
                            setIsTxDialogOpen(true)
                          }}
                          className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
                          title="Edit transaction"
                          aria-label="Edit transaction"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTransaction(tx.id)}
                          className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Delete transaction"
                          aria-label="Delete transaction"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Transaction Modal */}
      <AddTransactionDialog
        isOpen={isTxDialogOpen}
        onClose={() => setIsTxDialogOpen(false)}
        onSave={handleSaveTransaction}
        editingTransaction={editingTx}
        learningCourses={learning}
      />

      {/* Set Monthly Budget Modal */}
      <SetBudgetDialog
        isOpen={isBudgetDialogOpen}
        onClose={() => setIsBudgetDialogOpen(false)}
        onSave={persistBudgetLimit}
        currentBudget={budgetLimit}
      />
    </div>
  )
}
