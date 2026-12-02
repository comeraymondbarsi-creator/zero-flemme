import { useEffect } from 'react'
import { getMeta, setMeta } from '../db/db'
import { dkey } from '../logic/dates'
import { nextReminderToday, reminderText, shouldRemind } from '../logic/reminder'
import type { State } from '../logic/state'
import { showNotif } from '../services/notify'

/**
 * Pendant que l'appli est ouverte en arrière-plan, prévient à l'heure prévue
 * (le service worker fait pareil avec la synchro périodique quand le téléphone le permet).
 */
export function useReminders(s: State, disabled: boolean) {
  useEffect(() => {
    if (disabled || !s.notif || !s.profile) return
    const at = nextReminderToday(s, new Date())
    if (!at) return
    const timer = window.setTimeout(
      async () => {
        const now = new Date()
        // au premier plan, l'écran d'accueil le dit déjà
        if (document.visibilityState === 'visible') return
        const last = (await getMeta('lastReminder').catch(() => null)) as string | null
        if (!shouldRemind(s, now, last)) return
        const t = reminderText(s, now)
        if (await showNotif(t.title, t.body)) await setMeta('lastReminder', dkey(now))
      },
      at.getTime() - Date.now() + 500,
    )
    return () => window.clearTimeout(timer)
  }, [s, disabled])
}
