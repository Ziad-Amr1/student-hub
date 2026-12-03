import * as PopoverPrimitive from '@radix-ui/react-popover'
import { cx } from '../../utils/cx'
import { useDocumentDir } from '../../hooks/useDocumentDir'

// Shared shadcn-style Popover primitive (JS port of the shadcn/ui popover,
// rebuilt on Huby tokens). Layers on `--z-dropdown` and respects document dir inside portals.

function Popover({ ...props }) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />
}

function PopoverTrigger({ ...props }) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

function PopoverContent({ className, align = 'center', sideOffset = 4, dir, ...props }) {
  const docDir = useDocumentDir()
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        dir={dir ?? docDir}
        align={align}
        sideOffset={sideOffset}
        className={cx(
          'z-(--z-dropdown) rounded-lg border border-border bg-popover text-popover-foreground shadow-lg outline-none',
          'data-[side=bottom]:mt-1 data-[side=top]:-mt-1',
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}

function PopoverAnchor({ ...props }) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />
}

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor }