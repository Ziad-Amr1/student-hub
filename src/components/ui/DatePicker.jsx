import { format } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import { CalendarIcon } from 'lucide-react'
import { cx } from '../../utils/cx'
import { useDocumentDir } from '../../hooks/useDocumentDir'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import Calendar from './Calendar'

// Shared shadcn-style DatePicker — JS port of the shadcn/ui date-picker
// rebuilt on the shared Popover + Calendar primitives.

export default function DatePicker({
  value,
  onChange,
  placeholder = 'Pick a date',
  className,
  ...props
}) {
  const docDir = useDocumentDir()
  const locale = docDir === 'rtl' ? ar : enUS
  const triggerLabel = value ? `Date: ${format(value, 'PPP', { locale })}` : placeholder

  return (
    <Popover>
      <PopoverTrigger
        aria-label={triggerLabel}
        className={cx(
          'inline-flex items-center justify-between gap-2 rounded-md border border-input bg-surface px-3 py-2 text-sm text-start text-foreground cursor-pointer',
          'transition-[border-color,box-shadow] duration-150 ease-standard',
          'focus:border-primary focus:shadow-[0_0_0_3px_var(--ring-soft)] focus:outline-none',
          className
        )}
        {...props}
      >
        <CalendarIcon
          aria-hidden="true"
          className="w-(--icon-sm) h-(--icon-sm) shrink-0 text-muted-foreground"
        />
        {value ? (
          <span>{format(value, 'PPP', { locale })}</span>
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <Calendar mode="single" selected={value} onSelect={onChange} locale={locale} />
      </PopoverContent>
    </Popover>
  )
}