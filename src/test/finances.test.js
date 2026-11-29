import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  formatCurrency,
  isSameMonth,
  calculateFinancialSummary,
  sortTransactionsDesc,
  DEFAULT_TRANSACTIONS,
} from '../utils/finances.js'

describe('finances utils', () => {
  it('formats currencies correctly', () => {
    assert.equal(formatCurrency(0), '$0.00')
    assert.equal(formatCurrency(25.5), '$25.50')
    assert.equal(formatCurrency(1200), '$1,200.00')
    assert.equal(formatCurrency(null), '$0.00')
  })

  it('checks same month accurately', () => {
    const ref = new Date(2026, 10, 15) // Nov 2026 (month index 10 = Nov)
    assert.equal(isSameMonth('2026-11-05', ref), true)
    assert.equal(isSameMonth('2026-11-30', ref), true)
    assert.equal(isSameMonth('2026-10-31', ref), false)
    assert.equal(isSameMonth('2027-11-05', ref), false)
  })

  it('calculates monthly budget and category breakdowns', () => {
    const ref = new Date(2026, 10, 30) // Nov 2026
    const summary = calculateFinancialSummary(DEFAULT_TRANSACTIONS, 600, ref)

    // Income in Nov: 600 (allowance) + 250 (stipend) = 850
    assert.equal(summary.monthlyIncome, 850)

    // Expenses in Nov: 85 (books) + 20 (software) + 55 (transport) + 24 (supplies) + 110 (food) = 294
    assert.equal(summary.monthlyExpenses, 294)

    // Budget limit = 600 -> remaining = 600 - 294 = 306
    assert.equal(summary.remainingMonthlyBudget, 306)

    // Usage percent = 294 / 600 = 49%
    assert.equal(summary.budgetUsagePercent, 49)

    // Net balance = 850 - 294 = 556
    assert.equal(summary.netBalance, 556)

    // Category expenses
    assert.equal(summary.categoryExpenses.books, 85)
    assert.equal(summary.categoryExpenses.software, 20)
    assert.equal(summary.categoryExpenses.food, 110)
  })

  it('sorts transactions by date descending', () => {
    const sorted = sortTransactionsDesc(DEFAULT_TRANSACTIONS)
    assert.equal(sorted[0].date, '2026-11-18')
    assert.equal(sorted[sorted.length - 1].date, '2026-11-01')
  })
})
