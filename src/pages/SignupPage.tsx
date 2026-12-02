import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AuthCard } from '@/components/auth/AuthCard'
import { SignupForm } from '@/components/auth/SignupForm'
import { useAuth } from '@/hooks/useAuth'
import { useWatchlist } from '@/hooks/useWatchlist'

export default function SignupPage() {
  useDocumentTitle('Sign up')
  const { signUp, pending, error, clearError, configured } = useAuth()
  const { mode, entries } = useWatchlist()
  const [params] = useSearchParams()
  const next = params.get('next')
  useEffect(() => clearError, [clearError])
  const guestCount = mode === 'guest' ? entries.length : 0
  return (
    <AuthCard
      title="Create your account"
      subtitle={guestCount ? `You have ${guestCount} title${guestCount === 1 ? '' : 's'} saved on this device — you can add them to your account after signing up.` : 'Keep your list on every device and plan how to catch up.'}
      footer={
        <>
          Already have an account?{' '}
          <Link className="font-medium text-primary underline" to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}>
            Log in
          </Link>
        </>
      }
    >
      <SignupForm pending={pending} serverError={error ?? (configured ? null : 'Accounts are unavailable: Firebase is not configured for this build.')} onSubmit={(v) => void signUp(v.email, v.password, v.displayName)} />
    </AuthCard>
  )
}
