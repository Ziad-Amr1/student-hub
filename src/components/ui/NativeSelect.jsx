import { cx } from '../../utils/cx'
import { FIELD_CONTROL_CLASSES } from './formStyles'

export default function NativeSelect({ className, children, ...props }) {
  return (
    <select
      className={cx(
        FIELD_CONTROL_CLASSES,
        'appearance-none bg-none cursor-pointer text-sm text-start leading-normal flex items-center',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}
