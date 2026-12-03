import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cx } from '../../utils/cx'
import { useDocumentDir } from '../../hooks/useDocumentDir'

export function Tabs({ dir, ...props }) {
  const docDir = useDocumentDir()
  return <TabsPrimitive.Root dir={dir ?? docDir} {...props} />
}

export function TabsList({ className, ...props }) {
  return (
    <TabsPrimitive.List
      className={cx(
        'concentric-outer [--concentric-outer-r:var(--radius-lg)] [--concentric-border:0px] [--concentric-pad:4px]',
        'inline-flex h-10 items-center justify-center rounded-lg bg-surface-muted p-1 text-muted-foreground',
        className
      )}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }) {
  return (
    <TabsPrimitive.Trigger
      className={cx(
        'concentric-inner inline-flex items-center justify-center whitespace-nowrap px-3 py-1.5 text-sm font-medium transition-all cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        'data-[state=active]:bg-surface data-[state=active]:text-foreground data-[state=active]:shadow-xs',
        className
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }) {
  return (
    <TabsPrimitive.Content
      className={cx(
        'mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        className
      )}
      {...props}
    />
  )
}
