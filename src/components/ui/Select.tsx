import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import { FieldShell } from './Field'
import { describedBy, inputClass } from './fieldUtils'
import { cx } from './cx'

export interface Option {
  value: string
  label: string
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label: string
  options: readonly Option[]
  placeholder?: string
  hint?: ReactNode
  error?: string | null
}

export function Select({ label, options, placeholder, hint, error, id, className, ...rest }: SelectProps) {
  const generated = useId()
  const selectId = id ?? generated
  return (
    <FieldShell id={selectId} label={label} hint={hint} error={error} className={className}>
      <select id={selectId} className={cx(inputClass, 'h-10 py-0')} aria-invalid={error ? true : undefined} aria-describedby={describedBy(selectId, hint, error)} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}
