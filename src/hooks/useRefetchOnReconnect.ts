import { useEffect, useRef } from 'react'
import { useOnlineStatus } from './useOnlineStatus'

export function useRefetchOnReconnect(refetch: () => void): void {
  const online = useOnlineStatus()
  const wasOnline = useRef(online)
  useEffect(() => {
    if (online && !wasOnline.current) refetch()
    wasOnline.current = online
  }, [online, refetch])
}
