import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AuthCard } from '@/components/auth/AuthCard'
import { LoginForm } from '@/components/auth/LoginForm'
import { useAuth } from '@/hooks/useAuth'

export default function LoginPage() {
  useDocumentTitle('Log in')
  const { logIn, pending, error, clearError, configured } = useAuth()
  const [params] = useSearchParams()
  const next = params.get('next')
  useEffect(() => clearError, [clearError])
  return (
    <AuthCard
      title="Log in"
      subtitle={next ? 'Log in to continue to that page.' : 'Your list, plans and dashboard are waiting.'}
      footer={
        <>
          New here?{' '}
          <Link className="font-medium text-primary underline" to={`/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`}>
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm pending={pending} serverError={error ?? (configured ? null : 'Accounts are unavailable: Firebase is not configured for this build.')} onSubmit={(v) => void logIn(v.email, v.password)} />
    </AuthCard>
  )
}
