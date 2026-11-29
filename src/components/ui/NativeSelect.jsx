import { cx } from '../../utils/cx'
import { FIELD_CONTROL_CLASSES } from './formStyles'

export default function NativeSelect({ className, children, ...props }) {
  return (
    <select className={cx(FIELD_CONTROL_CLASSES, 'cursor-pointer text-sm', className)} {...props}>
      {children}
    </select>
  )
}
