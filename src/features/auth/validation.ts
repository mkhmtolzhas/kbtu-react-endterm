import { z } from 'zod'

export interface SignupValues {
  email: string
  displayName: string
  password: string
  confirmPassword: string
}

export interface LoginValues {
  email: string
  password: string
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>

const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', message: 'Password must be at least 8 characters', test: (p: string) => p.length >= 8 },
  { id: 'digit', label: 'At least one number', message: 'Password must contain at least one number', test: (p: string) => /\d/.test(p) },
  { id: 'special', label: 'At least one special character', message: 'Password must contain at least one special character', test: (p: string) => /[^A-Za-z0-9\s]/.test(p) },
] as const

export function passwordChecks(password: string) {
  return PASSWORD_RULES.map((rule) => ({ id: rule.id, label: rule.label, ok: rule.test(password) }))
}

const emailSchema = z.email({ message: 'Enter a valid email address' })

export function validateSignup(values: SignupValues): FieldErrors<SignupValues> {
  const errors: FieldErrors<SignupValues> = {}
  if (!emailSchema.safeParse(values.email.trim()).success) errors.email = 'Enter a valid email address'
  const name = values.displayName.trim()
  if (name.length < 1) errors.displayName = 'Enter a display name'
  else if (name.length > 40) errors.displayName = 'Display name must be at most 40 characters'
  const failed = PASSWORD_RULES.find((rule) => !rule.test(values.password))
  if (failed) errors.password = failed.message
  if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match'
  return errors
}

export function validateLogin(values: LoginValues): FieldErrors<LoginValues> {
  const errors: FieldErrors<LoginValues> = {}
  if (!emailSchema.safeParse(values.email.trim()).success) errors.email = 'Enter a valid email address'
  if (!values.password) errors.password = 'Enter your password'
  return errors
}

export function validateDisplayName(name: string): string | null {
  const trimmed = name.trim()
  if (trimmed.length < 1) return 'Enter a display name'
  if (trimmed.length > 40) return 'Display name must be at most 40 characters'
  return null
}

/** Only same-origin paths are allowed as post-login redirects (open-redirect guard). */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  return next
}
