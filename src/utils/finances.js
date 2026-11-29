/**
 * Personal Student Budget & Expense Tracker utilities for Huby
 */

export const EXPENSE_CATEGORIES = [
  { value: 'tuition', label: 'Tuition & University Fees', color: 'rose' },
  { value: 'books', label: 'Textbooks & Course Materials', color: 'blue' },
  { value: 'software', label: 'Software & Online Subscriptions', color: 'purple' },
  { value: 'food', label: 'Campus Dining & Groceries', color: 'amber' },
  { value: 'transport', label: 'Transportation & Commuting', color: 'emerald' },
  { value: 'supplies', label: 'Stationery & Supplies', color: 'cyan' },
  { value: 'other', label: 'Other Academic Expenses', color: 'gray' },
]

export const INCOME_CATEGORIES = [
  { value: 'allowance', label: 'Family / Student Allowance', color: 'emerald' },
  { value: 'scholarship', label: 'Academic Scholarship / Grant', color: 'blue' },
  { value: 'stipend', label: 'Part-time / TA Stipend', color: 'purple' },
  { value: 'other_income', label: 'Other Income', color: 'gray' },
]

export const DEFAULT_BUDGET = 600

export const DEFAULT_TRANSACTIONS = [
  {
    id: 'tx-1',
    title: 'Monthly Student Allowance',
    type: 'income',
    amount: 600,
    category: 'allowance',
    date: '2026-11-01',
  },
  {
    id: 'tx-2',
    title: 'Operating Systems Concepts Textbook',
    type: 'expense',
    amount: 85,
    category: 'books',
    date: '2026-11-03',
  },
  {
    id: 'tx-3',
    title: 'Github Copilot & JetBrains Student Tools',
    type: 'expense',
    amount: 20,
    category: 'software',
    date: '2026-11-05',
  },
  {
    id: 'tx-4',
    title: 'Campus Transit Monthly Pass',
    type: 'expense',
    amount: 55,
    category: 'transport',
    date: '2026-11-06',
  },
  {
    id: 'tx-5',
    title: 'Engineering Lab Notebooks & Pens',
    type: 'expense',
    amount: 24,
    category: 'supplies',
    date: '2026-11-12',
  },
  {
    id: 'tx-6',
    title: 'Undergraduate Research Assistant Stipend',
    type: 'income',
    amount: 250,
    category: 'stipend',
    date: '2026-11-15',
  },
  {
    id: 'tx-7',
    title: 'Campus Cafeteria Meal Card Recharge',
    type: 'expense',
    amount: 110,
    category: 'food',
    date: '2026-11-18',
  },
]

/**
 * Returns YYYY-MM-DD for a given date
 */
export function getIsoDateKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Formats a monetary number to currency string e.g. "$120.00"
 */
export function formatCurrency(amount, currency = 'USD') {
  if (amount == null || isNaN(amount)) return '$0.00'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

/**
 * Checks if a date string belongs to the same year and month as a given date
 */
export function isSameMonth(dateStr, referenceDate = new Date()) {
  if (!dateStr) return false
  const [y, m] = dateStr.split('-').map((s) => parseInt(s, 10))
  return y === referenceDate.getFullYear() && m === referenceDate.getMonth() + 1
}

/**
 * Calculates current month and all-time financial summaries
 */
export function calculateFinancialSummary(transactions = [], monthlyBudgetLimit = DEFAULT_BUDGET, now = new Date()) {
  let monthlyExpenses = 0
  let monthlyIncome = 0
  let allTimeExpenses = 0
  let allTimeIncome = 0

  const categoryExpenses = {}

  transactions.forEach((tx) => {
    const amt = parseFloat(tx.amount) || 0
    const inCurrentMonth = isSameMonth(tx.date, now)

    if (tx.type === 'expense') {
      allTimeExpenses += amt
      if (inCurrentMonth) {
        monthlyExpenses += amt
        categoryExpenses[tx.category] = (categoryExpenses[tx.category] || 0) + amt
      }
    } else if (tx.type === 'income') {
      allTimeIncome += amt
      if (inCurrentMonth) {
        monthlyIncome += amt
      }
    }
  })

  const remainingMonthlyBudget = Math.max(0, monthlyBudgetLimit - monthlyExpenses)
  const budgetUsagePercent = monthlyBudgetLimit > 0 ? Math.round((monthlyExpenses / monthlyBudgetLimit) * 100) : 0
  const netBalance = allTimeIncome - allTimeExpenses

  return {
    monthlyBudgetLimit,
    monthlyExpenses,
    monthlyIncome,
    remainingMonthlyBudget,
    budgetUsagePercent,
    allTimeExpenses,
    allTimeIncome,
    netBalance,
    categoryExpenses,
  }
}

/**
 * Sorts transactions chronologically descending (newest first)
 */
export function sortTransactionsDesc(transactions = []) {
  return [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date))
}
