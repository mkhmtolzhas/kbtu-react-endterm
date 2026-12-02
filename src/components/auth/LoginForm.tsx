import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { validateLogin, type FieldErrors, type LoginValues } from '@/features/auth/validation'
import { FormError } from './FormError'

interface LoginFormProps {
  pending: boolean
  /** Another sign-in method is in progress. */
  disabled?: boolean
  serverError: string | null
  onSubmit: (values: LoginValues) => void
}

export function LoginForm({ pending, disabled = false, serverError, onSubmit }: LoginFormProps) {
  const [values, setValues] = useState<LoginValues>({ email: '', password: '' })
  const [errors, setErrors] = useState<FieldErrors<LoginValues>>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = validateLogin(values)
    setErrors(found)
    if (Object.keys(found).length) {
      document.getElementById(`login-${Object.keys(found)[0]}`)?.focus()
      return
    }
    onSubmit(values)
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <FormError message={serverError} />
      <Field id="login-email" label="Email" type="email" autoComplete="email" inputMode="email" required value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} error={errors.email} />
      <Field id="login-password" label="Password" type="password" autoComplete="current-password" required value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} error={errors.password} />
      <Button type="submit" loading={pending} disabled={disabled} className="mt-2">
        Log in
      </Button>
    </form>
  )
}
