import { useState, useEffect } from 'react'
import { FileText, Check, Trash2, ArrowUpRight } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { useNotes } from '../../hooks/useNotes'
import { cx } from '../../utils/cx'

const STORAGE_KEY = 'student-hub:scratchpad'

export default function Scratchpad({ className }) {
  const [content, setContent] = useState('')
  const [statusMessage, setStatusMessage] = useState('Autosaved')
  const [savingNote, setSavingNote] = useState(false)
  const { createNote } = useNotes()

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) setContent(saved)
    } catch {
      // LocalStorage access restricted or unavailable
    }
  }, [])

  const handleChange = (e) => {
    const val = e.target.value
    setContent(val)
    setStatusMessage('Saving...')
    try {
      localStorage.setItem(STORAGE_KEY, val)
      setStatusMessage('Autosaved')
    } catch {
      setStatusMessage('Error saving')
    }
  }

  const handleClear = () => {
    if (!content.trim()) return
    setContent('')
    try {
      localStorage.removeItem(STORAGE_KEY)
      setStatusMessage('Cleared')
      setTimeout(() => setStatusMessage('Autosaved'), 2000)
    } catch {
      // ignore
    }
  }

  const handleSaveToNotes = async () => {
    const trimmed = content.trim()
    if (!trimmed || savingNote) return

    setSavingNote(true)
    try {
      // Derive title from first line or generate timestamped fallback
      const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean)
      const title = lines[0]?.slice(0, 80) || `Scratchpad ${new Date().toLocaleDateString()}`
      const noteBody = lines.length > 1 ? lines.slice(1).join('\n') : trimmed

      await createNote({
        title,
        content: noteBody || title,
        category: 'Scratchpad',
        pinned: false,
        tags: ['scratchpad', 'quick-note'],
      })

      setStatusMessage('Saved to Notes!')
      setTimeout(() => setStatusMessage('Autosaved'), 3000)
    } catch {
      setStatusMessage('Failed to save note')
    } finally {
      setSavingNote(false)
    }
  }

  return (
    <Card className={cx('flex flex-col', className)} aria-label="Quick scratchpad">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-body-base font-semibold flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            Quick Scratchpad
          </CardTitle>
          <CardDescription className="text-caption">
            Jot down thoughts instantly — zero forms, autosaved locally.
          </CardDescription>
        </div>
        <span className="text-caption text-muted-foreground font-mono flex items-center gap-1">
          <Check className="h-3 w-3 text-emerald-500" />
          {statusMessage}
        </span>
      </CardHeader>
      <CardContent className="flex-1 pb-3">
        <textarea
          dir="auto"
          value={content}
          onChange={handleChange}
          rows={4}
          placeholder="Jot down a quick thought, link, or snippet..."
          className="w-full resize-none rounded-lg border border-border bg-surface p-3 text-body-small text-foreground text-start bidi-plaintext placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:shadow-[0_0_0_3px_var(--ring-soft)] transition-all font-sans"
        />
      </CardContent>
      <CardFooter className="flex justify-between items-center pt-0 border-t-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleClear}
          disabled={!content.trim()}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleSaveToNotes}
          disabled={!content.trim() || savingNote}
        >
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          Save to Notes
        </Button>
      </CardFooter>
    </Card>
  )
}
