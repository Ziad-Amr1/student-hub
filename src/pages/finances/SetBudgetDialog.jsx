import { useState, useEffect } from 'react'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'

export default function SetBudgetDialog({
  isOpen,
  onClose,
  onSave,
  currentBudget = 600,
}) {
  const [budget, setBudget] = useState(String(currentBudget))
  const [error, setError] = useState('')

  useEffect(() => {
    setBudget(String(currentBudget))
    setError('')
  }, [currentBudget, isOpen])

  const handleSubmit = (e) => {
    e.preventDefault()
    const num = parseFloat(budget)
    if (isNaN(num) || num <= 0) {
      setError('Please provide a valid monthly budget limit.')
      return
    }

    onSave(num)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Set Monthly Budget Limit"
      description="Define how much you plan to spend per month for campus and learning expenses."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-2.5 rounded-lg text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-foreground mb-1.5">Monthly Limit ($)</label>
          <Input
            type="number"
            step="10"
            min="10"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="600"
            required
            autoFocus
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-border/60">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save Budget
          </Button>
        </div>
      </form>
    </Modal>
  )
}
