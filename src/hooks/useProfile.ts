import { useCallback, useState } from 'react'
import { validateDisplayName } from '@/features/auth/validation'
import { authService } from '@/services/firebase/authService'
import { getProfile, updateDisplayName } from '@/services/firebase/profileRepository'
import { useAuth } from './useAuth'
import { useQuery } from './useQuery'
import { useRefetchOnReconnect } from './useRefetchOnReconnect'
import { useToast } from './useToast'

export function useProfile() {
  const { user, setDisplayName } = useAuth()
  const toast = useToast()
  const uid = user?.uid ?? null
  const fetcher = useCallback(async () => ({ data: await getProfile(uid!), stale: false, savedAt: Date.now() }), [uid])
  const profile = useQuery(uid ? `Profile:${uid}` : null, fetcher)
  useRefetchOnReconnect(profile.refetch)
  const [saving, setSaving] = useState(false)

  const rename = useCallback(
    async (name: string): Promise<string | null> => {
      const error = validateDisplayName(name)
      if (error) return error
      if (!user) return 'You are signed out'
      setSaving(true)
      try {
        await Promise.all([updateDisplayName(user.uid, user.email, name.trim()), authService.updateDisplayName(name.trim())])
        setDisplayName(name.trim())
        profile.refetch()
        toast.success('Display name updated')
        return null
      } catch {
        toast.error('Couldn’t update your name. Please try again.')
        return 'Couldn’t save — try again'
      } finally {
        setSaving(false)
      }
    },
    [user, setDisplayName, profile, toast],
  )

  return { user, profile: profile.data ?? null, loading: profile.status === 'loading', error: profile.error, rename, saving }
}
