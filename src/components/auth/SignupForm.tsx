import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { cx } from '@/components/ui/cx'
import { passwordChecks, validateSignup, type FieldErrors, type SignupValues } from '@/features/auth/validation'
import { FormError } from './FormError'

interface SignupFormProps {
  pending: boolean
  /** Another sign-in method is in progress. */
  disabled?: boolean
  serverError: string | null
  onSubmit: (values: SignupValues) => void
}

export function SignupForm({ pending, disabled = false, serverError, onSubmit }: SignupFormProps) {
  const [values, setValues] = useState<SignupValues>({ email: '', displayName: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState<FieldErrors<SignupValues>>({})
  const [submitted, setSubmitted] = useState(false)
  const checks = passwordChecks(values.password)

  const change = (field: keyof SignupValues) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = { ...values, [field]: e.target.value }
    setValues(next)
    if (submitted) setErrors(validateSignup(next))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    const found = validateSignup(values)
    setErrors(found)
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0]
      document.getElementById(`signup-${first}`)?.focus()
      return
    }
    onSubmit(values)
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4" aria-describedby="signup-server-error">
      <div id="signup-server-error">
        <FormError message={serverError} />
      </div>
      <Field id="signup-email" label="Email" type="email" autoComplete="email" inputMode="email" required value={values.email} onChange={change('email')} error={errors.email} />
      <Field id="signup-displayName" label="Display name" autoComplete="nickname" required maxLength={40} value={values.displayName} onChange={change('displayName')} error={errors.displayName} />
      <Field
        id="signup-password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        value={values.password}
        onChange={change('password')}
        error={errors.password}
        hint={
          <ul className="flex flex-col gap-0.5" aria-label="Password requirements">
            {checks.map((c) => (
              <li key={c.id} className={cx(c.ok ? 'text-success' : 'text-muted')}>
                <span aria-hidden>{c.ok ? '✓' : '•'}</span> {c.label}
                <span className="sr-only">{c.ok ? ' — met' : ' — not met'}</span>
              </li>
            ))}
          </ul>
        }
      />
      <Field id="signup-confirmPassword" label="Confirm password" type="password" autoComplete="new-password" required value={values.confirmPassword} onChange={change('confirmPassword')} error={errors.confirmPassword} />
      <Button type="submit" loading={pending} disabled={disabled} className="mt-2">
        Create account
      </Button>
    </form>
  )
}
