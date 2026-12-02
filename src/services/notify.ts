// Notifications sans serveur :
// - pendant que l'appli est ouverte (ou en arrière-plan récent), un minuteur prévient à l'heure choisie ;
// - sur Android (Chrome, appli installée), la « synchro périodique » permet au service worker
//   de vérifier de temps en temps et de prévenir si la séance du jour n'est pas faite.
// Pour un rappel 100 % fiable, le fichier .ics (calendrier du téléphone) reste le meilleur moyen.

export const notifSupported = () => typeof window !== 'undefined' && 'Notification' in window

export const notifPermission = (): NotificationPermission | 'unsupported' =>
  notifSupported() ? Notification.permission : 'unsupported'

export async function askNotif(): Promise<NotificationPermission | 'unsupported'> {
  if (!notifSupported()) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

export async function showNotif(title: string, body: string) {
  if (notifPermission() !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) {
      await reg.showNotification(title, {
        body,
        tag: 'zf-rappel',
        icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
        badge: `${import.meta.env.BASE_URL}icons/badge-96.png`,
        data: { url: import.meta.env.BASE_URL },
      })
      return true
    }
    new Notification(title, { body })
    return true
  } catch {
    return false
  }
}

interface PeriodicSyncManager {
  register(tag: string, opts: { minInterval: number }): Promise<void>
  unregister(tag: string): Promise<void>
}

/** Active la vérification périodique en arrière-plan (Chrome Android, appli installée). */
export async function setPeriodicReminder(on: boolean): Promise<boolean> {
  try {
    const reg = (await navigator.serviceWorker?.getRegistration()) as
      (ServiceWorkerRegistration & { periodicSync?: PeriodicSyncManager }) | undefined
    if (!reg?.periodicSync) return false
    if (!on) {
      await reg.periodicSync.unregister('zf-rappel')
      return false
    }
    const st = await navigator.permissions.query({
      name: 'periodic-background-sync' as PermissionName,
    })
    if (st.state !== 'granted') return false
    await reg.periodicSync.register('zf-rappel', { minInterval: 60 * 60 * 1000 })
    return true
  } catch {
    return false
  }
}
