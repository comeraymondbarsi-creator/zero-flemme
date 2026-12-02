import { WEEKLY_XP, weeklyWins } from './quests'
import type { State } from './state'

export const BADGE_XP = 25

/** XP nécessaire pour atteindre le niveau L (V1 : need). */
export const need = (L: number) => 60 * L * (L - 1)

export const TITLES: [number, string][] = [
  [1, 'Recrue'],
  [2, 'Apprenti'],
  [3, 'Motivé'],
  [4, 'Régulier'],
  [5, 'Solide'],
  [6, 'Costaud'],
  [8, 'Athlète'],
  [10, 'Machine'],
  [13, 'Inarrêtable'],
  [16, 'Légende'],
]

export interface LevelInfo {
  L: number
  /** titre (« Recrue », « Solide »…) */
  t: string
  /** XP dans le niveau en cours */
  cur: number
  /** XP du niveau en cours au suivant */
  span: number
}

export function lvl(xp: number): LevelInfo {
  let L = 1
  while (xp >= need(L + 1)) L++
  let t = 'Recrue'
  for (const [n, s] of TITLES) if (L >= n) t = s
  return { L, t, cur: xp - need(L), span: need(L + 1) - need(L) }
}

/** XP total : séances + badges + quêtes du jour + défis de la semaine réussis. */
export function totalXP(s: State): number {
  const hist = s.hist.reduce((a, h) => a + (h.xp || 0), 0)
  const badges = BADGE_XP * Object.keys(s.badges).length
  const quests = Object.values(s.quests).reduce((a, q) => a + (q.done ? q.xp : 0), 0)
  return hist + badges + quests + WEEKLY_XP * weeklyWins(s)
}

/** XP d'une séance : base selon le type + 5 par série + 50 par exo débloqué. */
export const sessionXP = (k: 'full' | 'mini' | 'warm', sets: number, ups: number) =>
  (k === 'full' ? 40 : k === 'mini' ? 20 : 5) + 5 * sets + 50 * ups
