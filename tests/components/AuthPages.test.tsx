import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import LoginPage from '@/pages/LoginPage'
import SignupPage from '@/pages/SignupPage'
import { renderWithRouter } from '../helpers'

describe('Google sign-in button', () => {
  it('is offered on the login page next to the email form', async () => {
    renderWithRouter(<LoginPage />, '/login', '/login')
    expect(await screen.findByRole('button', { name: /continue with google/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /log in/i })).toBeTruthy()
  })

  it('is offered on the signup page above the email form', async () => {
    renderWithRouter(<SignupPage />, '/signup', '/signup')
    expect(await screen.findByRole('button', { name: /sign up with google/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /create account/i })).toBeTruthy()
  })
})
