import { dkey, dow } from './dates'
import type { State } from './state'
import { missedDays } from './weeks'

/** Pas de notification après cette heure : on laisse dormir. */
export const QUIET_HOUR = 21

const atTime = (now: Date, time: string) => {
  const [h, m] = time.split(':').map(Number)
  const t = new Date(now)
  t.setHours(h || 0, m || 0, 0, 0)
  return t
}

const movedToday = (s: State, now: Date) => s.hist.some((h) => h.d === dkey(now))

/** Faut-il prévenir maintenant ? (jour prévu, heure passée, rien fait, pas déjà prévenu aujourd'hui) */
export function shouldRemind(s: State, now: Date, lastNotified?: string | null): boolean {
  if (!s.profile || !s.notif) return false
  if (lastNotified === dkey(now)) return false
  if (!s.profile.days.includes(dow(now))) return false
  if (movedToday(s, now)) return false
  if (now.getHours() >= QUIET_HOUR) return false
  return now >= atTime(now, s.profile.time)
}

/** Heure du rappel d'aujourd'hui si elle est encore à venir. */
export function nextReminderToday(s: State, now: Date): Date | null {
  if (!s.profile || !s.notif) return null
  if (!s.profile.days.includes(dow(now)) || movedToday(s, now)) return null
  const t = atTime(now, s.profile.time)
  return t > now ? t : null
}

export function reminderText(s: State, now: Date): { title: string; body: string } {
  const name = s.profile?.name ?? ''
  if (missedDays(s, now).length >= 1)
    return {
      title: 'Jamais deux fois de suite',
      body: `${name}, tu as raté la dernière séance. Même 2 minutes aujourd’hui, ça compte.`,
    }
  return {
    title: 'C’est l’heure : juste 2 minutes',
    body: `${name}, ouvre Zéro Flemme et lance « Juste 2 minutes ». Tu as le droit d’arrêter après.`,
  }
}
