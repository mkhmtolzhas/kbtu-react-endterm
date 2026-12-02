import type { InputHTMLAttributes } from 'react'
import { cx } from './cx'

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
}

export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label className={cx('inline-flex cursor-pointer items-center gap-2 text-sm text-text', className)}>
      <input type="checkbox" className="size-4 accent-[var(--nx-primary)]" {...rest} />
      {label}
    </label>
  )
}
