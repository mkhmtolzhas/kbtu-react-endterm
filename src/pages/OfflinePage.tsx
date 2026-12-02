import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { OfflineNotice } from '@/components/layout/OfflineNotice'
import { safeNext } from '@/features/auth/validation'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

export default function OfflinePage() {
  useDocumentTitle('Offline')
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const online = useOnlineStatus()
  const from = params.get('from')

  useEffect(() => {
    if (online && from) navigate(safeNext(from), { replace: true })
  }, [online, from, navigate])

  return <OfflineNotice onRetry={from ? () => navigate(safeNext(from), { replace: true }) : () => window.location.reload()} />
}
