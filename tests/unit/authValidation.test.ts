import { describe, expect, it } from 'vitest'
import { passwordChecks, safeNext, validateLogin, validateSignup } from '@/features/auth/validation'

const valid = { email: 'ann@example.com', displayName: 'Ann', password: 'secret#123', confirmPassword: 'secret#123' }

describe('validateSignup', () => {
  it('accepts valid input', () => {
    expect(validateSignup(valid)).toEqual({})
  })

  it('rejects an invalid email', () => {
    expect(validateSignup({ ...valid, email: 'ann@' }).email).toBe('Enter a valid email address')
  })

  it.each([
    ['sh#1', 'Password must be at least 8 characters'],
    ['password#', 'Password must contain at least one number'],
    ['password1', 'Password must contain at least one special character'],
  ])('rejects password %s', (password, message) => {
    expect(validateSignup({ ...valid, password, confirmPassword: password }).password).toBe(message)
  })

  it('rejects a mismatched confirmation', () => {
    expect(validateSignup({ ...valid, confirmPassword: 'secret#124' }).confirmPassword).toBe('Passwords do not match')
  })

  it('requires a display name of 1–40 characters', () => {
    expect(validateSignup({ ...valid, displayName: '  ' }).displayName).toBeTruthy()
    expect(validateSignup({ ...valid, displayName: 'x'.repeat(41) }).displayName).toBeTruthy()
  })

  it('reports each password rule', () => {
    expect(passwordChecks('abc').map((c) => c.ok)).toEqual([false, false, false])
    expect(passwordChecks('abcdefg1!').map((c) => c.ok)).toEqual([true, true, true])
  })
})

describe('validateLogin', () => {
  it('requires email and password', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({ email: 'Enter a valid email address', password: 'Enter your password' })
  })
})

describe('safeNext', () => {
  it.each([
    ['/planner?x=1', '/planner?x=1'],
    ['//evil.com', '/'],
    ['https://evil.com', '/'],
    ['/\\evil.com', '/'],
    [null, '/'],
    ['planner', '/'],
  ])('%s → %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected)
  })
})
