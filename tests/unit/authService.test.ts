import { describe, expect, it } from 'vitest'
import { authErrorMessage, isAuthCancelled, profileNameFrom } from '@/services/firebase/authService'

describe('profileNameFrom', () => {
  it('uses the Google display name', () => {
    expect(profileNameFrom('  Olzhas M ', 'o@example.com')).toBe('Olzhas M')
  })

  it('falls back to the email local part, then to a default', () => {
    expect(profileNameFrom(null, 'anime.fan@example.com')).toBe('anime.fan')
    expect(profileNameFrom('   ', '')).toBe('Nextep user')
  })

  it('keeps the name within the 40-character profile limit', () => {
    const name = profileNameFrom('x'.repeat(60), null)
    expect(name).toHaveLength(40)
  })
})

describe('Google sign-in errors', () => {
  it('treats a closed or replaced popup as a cancellation, not an error', () => {
    expect(isAuthCancelled({ code: 'auth/popup-closed-by-user' })).toBe(true)
    expect(isAuthCancelled({ code: 'auth/cancelled-popup-request' })).toBe(true)
    expect(isAuthCancelled({ code: 'auth/popup-blocked' })).toBe(false)
    expect(isAuthCancelled(new Error('boom'))).toBe(false)
  })

  it('maps provider errors to readable messages', () => {
    expect(authErrorMessage({ code: 'auth/popup-blocked' })).toMatch(/pop-ups/)
    expect(authErrorMessage({ code: 'auth/operation-not-allowed' })).toMatch(/not enabled/)
    expect(authErrorMessage({ code: 'auth/account-exists-with-different-credential' })).toMatch(/email and password/)
  })
})
