/** Browser notification helpers; the service worker registration is used when available (needed on Android/installed PWA). */
export const notifications = {
  supported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window
  },
  permission(): NotificationPermission | 'unsupported' {
    return notifications.supported() ? Notification.permission : 'unsupported'
  },
  async request(): Promise<NotificationPermission | 'unsupported'> {
    if (!notifications.supported()) return 'unsupported'
    return Notification.requestPermission()
  },
  async show(title: string, body: string, tag: string): Promise<boolean> {
    if (notifications.permission() !== 'granted') return false
    const options = { body, tag, icon: '/pwa-192x192.png', badge: '/pwa-64x64.png' }
    try {
      const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
      if (registration) await registration.showNotification(title, options)
      else new Notification(title, options)
      return true
    } catch {
      return false
    }
  },
}
