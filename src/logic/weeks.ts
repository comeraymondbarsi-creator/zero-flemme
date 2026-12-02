import { addD, dkey, dow, monday, parse } from './dates'
import type { State } from './state'

/** Nombre de vraies séances (V1 : nS) : les « 2 minutes » seules ne comptent pas. */
export const nS = (s: State) => s.hist.filter((h) => h.k !== 'warm').length

/** Points d'une séance pour la semaine : complète = 1, mini = 0,5. */
export const pointsOf = (k: string) => (k === 'full' ? 1 : k === 'mini' ? 0.5 : 0)

export type WeekStatus = 'ok' | 'cur' | 'first' | 'joker' | 'miss'

export interface WeeksInfo {
  /** semaines réussies d'affilée */
  streak: number
  best: number
  jokers: number
  list: { k: string; pts: number; st: WeekStatus }[]
  /** séances visées par semaine */
  goal: number
  /** points de la semaine en cours */
  pts: number
}

/**
 * Semaines réussies et jokers (V1 : weeks).
 * Toutes les 3 semaines réussies, on gagne un joker (2 max) qui sauve une semaine ratée.
 */
export function weeks(s: State, now = new Date()): WeeksInfo {
  const goal = s.profile?.days.length || 3
  const map: Record<string, number> = {}
  for (const h of s.hist) {
    const k = dkey(monday(parse(h.d)))
    map[k] = (map[k] || 0) + pointsOf(h.k)
  }
  const start = monday(parse(s.created))
  const cur = dkey(monday(now))
  const sk = dkey(start)
  let streak = 0
  let best = 0
  let jokers = 0
  let succ = 0
  const list: WeeksInfo['list'] = []
  for (let w = start, i = 0; dkey(w) <= cur && i < 600; w = addD(w, 7), i++) {
    const k = dkey(w)
    const pts = map[k] || 0
    let st: WeekStatus
    if (pts >= goal) {
      st = 'ok'
      streak++
      succ++
      if (succ % 3 === 0 && jokers < 2) jokers++
    } else if (k === cur) st = 'cur'
    else if (k === sk) st = 'first'
    else if (jokers > 0) {
      jokers--
      st = 'joker'
    } else {
      st = 'miss'
      streak = 0
    }
    best = Math.max(best, streak)
    list.push({ k, pts, st })
  }
  return { streak, best, jokers, list, goal, pts: map[cur] || 0 }
}

/** Jours où une vraie séance a été faite. */
export const doneDays = (s: State) => new Set(s.hist.filter((h) => h.k !== 'warm').map((h) => h.d))

/**
 * Jours prévus ratés d'affilée depuis la dernière séance (7 jours max).
 * Sert à la règle « jamais deux fois de suite ».
 */
export function missedDays(s: State, now = new Date()): Date[] {
  if (!s.profile) return []
  const done = doneDays(s)
  if (done.has(dkey(now))) return []
  const out: Date[] = []
  for (let i = 1; i <= 7; i++) {
    const d = addD(now, -i)
    const k = dkey(d)
    if (k < s.created || done.has(k)) break
    if (s.profile.days.includes(dow(d))) out.push(d)
  }
  return out
}

/** Dernier jour prévu raté (V1 : missed). */
export const missed = (s: State, now = new Date()) => missedDays(s, now)[0] ?? null

/** Test du mois : 3 jours après le début, puis toutes les 4 semaines. */
export function retestDue(s: State, now = new Date()): 'first' | 'month' | null {
  const last = s.tests.length ? s.tests[s.tests.length - 1].d : null
  const base = last ? addD(parse(last), 28) : addD(parse(s.created), 3)
  return dkey(base) <= dkey(now) ? (last ? 'month' : 'first') : null
}

export const nextTestDate = (s: State) =>
  s.tests.length ? dkey(addD(parse(s.tests[s.tests.length - 1].d), 28)) : null

/** Prochain jour d'entraînement après aujourd'hui (0 = lundi). */
export function nextTrainingDay(s: State, now = new Date()): number | null {
  if (!s.profile) return null
  for (let i = 1; i <= 7; i++) {
    const d = addD(now, i)
    if (s.profile.days.includes(dow(d))) return dow(d)
  }
  return null
}
