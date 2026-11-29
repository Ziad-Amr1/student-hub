import { useState, useEffect } from 'react'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/NativeSelect'
import Button from '../../components/ui/Button'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, getIsoDateKey } from '../../utils/finances'

export default function AddTransactionDialog({
  isOpen,
  onClose,
  onSave,
  editingTransaction = null,
  learningCourses = [],
}) {
  const [title, setTitle] = useState('')
  const [type, setType] = useState('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('books')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [learningId, setLearningId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (editingTransaction) {
      setTitle(editingTransaction.title || '')
      setType(editingTransaction.type || 'expense')
      setAmount(String(editingTransaction.amount || ''))
      setCategory(editingTransaction.category || (editingTransaction.type === 'income' ? 'allowance' : 'books'))
      setDate(editingTransaction.date || new Date().toISOString().slice(0, 10))
      setLearningId(editingTransaction.learningId || '')
    } else {
      setTitle('')
      setType('expense')
      setAmount('')
      setCategory('books')
      setDate(new Date().toISOString().slice(0, 10))
      setLearningId('')
    }
    setError('')
  }, [editingTransaction, isOpen])

  const activeCategories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please provide a title or description.')
      return
    }

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount greater than zero.')
      return
    }

    onSave({
      id: editingTransaction?.id || `tx-${Date.now()}`,
      title: title.trim(),
      type,
      amount: numAmount,
      category,
      date,
      learningId: learningId || null,
    })
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingTransaction ? 'Edit Transaction' : 'Record Student Expense or Income'}
      description="Track textbook purchases, tuition fees, meals, and student allowances."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-2.5 rounded-lg text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
            {error}
          </div>
        )}

        {/* Transaction Type Radio Selector */}
        <div>
          <label className="block text-xs font-medium text-foreground mb-1.5">Type</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setType('expense')
                setCategory('books')
              }}
              className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors border ${
                type === 'expense'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 font-semibold'
                  : 'bg-muted/40 border-border/60 text-muted-foreground hover:bg-muted'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income')
                setCategory('allowance')
              }}
              className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors border ${
                type === 'income'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'bg-muted/40 border-border/60 text-muted-foreground hover:bg-muted'
              }`}
            >
              Income / Allowance
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-foreground mb-1.5">Description</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === 'expense' ? 'e.g. Algorithms Textbook or Campus Lunch' : 'e.g. Monthly Allowance or Scholarship'}
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Amount ($)</label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Category</label>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              {activeCategories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Date</label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          {learningCourses.length > 0 && type === 'expense' && (
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Linked Course (Optional)
              </label>
              <Select value={learningId} onChange={(e) => setLearningId(e.target.value)}>
                <option value="">None (General campus expense)</option>
                {learningCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-border/60">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {editingTransaction ? 'Save Transaction' : 'Record Transaction'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
