import { describe, expect, it } from 'vitest'
import { addD, dkey } from './dates'
import { nextReminderToday, reminderText, shouldRemind } from './reminder'
import { makeState, session } from './testUtils'

// mercredi 2 décembre 2026 (jour prévu : lun/mer/ven)
const WED = (h: number, m = 0) => new Date(2026, 11, 2, h, m)

describe('rappels', () => {
  const s = makeState({ now: WED(12) })
  s.notif = true

  it('prévient après l’heure prévue, un jour d’entraînement', () => {
    expect(shouldRemind(s, WED(17, 29))).toBe(false)
    expect(shouldRemind(s, WED(17, 30))).toBe(true)
    expect(shouldRemind(s, WED(20, 59))).toBe(true)
  })

  it('pas le soir tard, pas deux fois, pas les jours de repos', () => {
    expect(shouldRemind(s, WED(21, 5))).toBe(false)
    expect(shouldRemind(s, WED(18), dkey(WED(18)))).toBe(false)
    expect(shouldRemind(s, new Date(2026, 11, 3, 18))).toBe(false) // jeudi
  })

  it('pas si on a déjà bougé aujourd’hui (même 2 minutes)', () => {
    const t = { ...s, hist: [session(WED(8), 'warm')] }
    expect(shouldRemind(t, WED(18))).toBe(false)
  })

  it('pas si les rappels sont coupés', () => {
    expect(shouldRemind({ ...s, notif: false }, WED(18))).toBe(false)
  })

  it('heure du prochain rappel aujourd’hui', () => {
    expect(nextReminderToday(s, WED(9))?.getHours()).toBe(17)
    expect(nextReminderToday(s, WED(18))).toBeNull()
  })

  it('message « jamais deux fois de suite » après un raté', () => {
    const t = { ...s, created: dkey(addD(WED(0), -20)), hist: [session(addD(WED(0), -5))] }
    expect(reminderText(t, WED(18)).title).toMatch(/Jamais deux fois/)
    const u = { ...s, created: dkey(addD(WED(0), -20)), hist: [session(addD(WED(0), -2))] }
    expect(reminderText(u, WED(18)).title).toMatch(/juste 2 minutes/)
  })
})
