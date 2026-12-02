import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AuthCard } from '@/components/auth/AuthCard'
import { GoogleSignIn } from '@/components/auth/GoogleSignIn'
import { SignupForm } from '@/components/auth/SignupForm'
import { useAuth } from '@/hooks/useAuth'
import { useGoogleSignIn } from '@/hooks/useGoogleSignIn'
import { useWatchlist } from '@/hooks/useWatchlist'

export default function SignupPage() {
  useDocumentTitle('Sign up')
  const { signUp, error, clearError, configured } = useAuth()
  const google = useGoogleSignIn()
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
      <GoogleSignIn label="Sign up with Google" busy={google.busy} disabled={google.disabled || !configured} onClick={() => void google.signIn()} />
      <SignupForm pending={google.passwordPending} disabled={google.busy} serverError={error ?? (configured ? null : 'Accounts are unavailable: Firebase is not configured for this build.')} onSubmit={(v) => void signUp(v.email, v.password, v.displayName)} />
    </AuthCard>
  )
}
