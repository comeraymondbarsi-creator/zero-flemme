import { CAT, LAD, X, type Cat } from '../data/exercises'
import { addD, dkey, hash, monday, parse } from './dates'
import { incr, uniS } from './exercise'
import { plan } from './plan'
import { holdOf, repsOf } from './stats'
import type { QuestRec, State, WeeklyRec } from './state'

export const QUEST_XP = 15
export const WEEKLY_XP = 50

// ---------- quête du jour : un petit défi, adapté au niveau, à faire quand on veut

type QuestMaker = (s: State, dateKey: string) => Omit<QuestRec, 'xp'>

const QUESTS: Record<string, QuestMaker> = {
  maxpush: (s) => {
    const pr = s.prog.push
    const x = X[pr.rung]
    return {
      id: 'maxpush',
      ex: pr.rung,
      text: `Une série de ${x.n.toLowerCase()} quand tu veux aujourd’hui : vise ${pr.target + incr(pr.rung, s.profile!.goal)}${uniS(x)}, propre.`,
    }
  },
  core: (s) => {
    const pr = s.prog.core
    const x = X[pr.rung]
    const v = x.t === 's' ? `${pr.target + 10} secondes` : `${pr.target + 2} répétitions`
    return { id: 'core', ex: pr.rung, text: `${x.n} : ${v}${uniS(x)}, en une fois.` }
  },
  squats: (s) => {
    const lvl = LAD.legs.indexOf(s.prog.legs.rung)
    const n = lvl <= 0 ? 30 : lvl <= 2 ? 50 : 80
    return {
      id: 'squats',
      ex: lvl <= 0 ? 'g1' : 'g2',
      text: `${n} squats dans la journée, en plusieurs fois (par exemple 10 à chaque pause).`,
    }
  },
  pull: (s) => {
    const pr = s.prog.pull
    const x = X[pr.rung]
    const v = x.t === 's' ? `${pr.target} secondes` : `${pr.target}${uniS(x)}`
    return { id: 'pull', ex: pr.rung, text: `Une série bonus de ${x.n.toLowerCase()} : ${v}.` }
  },
  wallsit: (s) => {
    const lvl = LAD.legs.indexOf(s.prog.legs.rung)
    return {
      id: 'wallsit',
      text: `Chaise contre le mur : dos au mur, cuisses parallèles au sol, tiens ${30 + 10 * Math.min(3, lvl)} secondes.`,
    }
  },
  tech: (s, dk) => {
    const c: Cat = (['push', 'legs'] as Cat[])[hash(dk) % 2]
    const x = X[s.prog[c].rung]
    return {
      id: 'tech',
      ex: x.id,
      text: `Technique d’abord : 3 ${x.t === 's' ? 'positions parfaites de' : 'répétitions parfaites de'} ${x.n.toLowerCase()}, au ralenti. Regarde l’animation avant.`,
    }
  },
  stretch: () => ({
    id: 'stretch',
    text: '5 minutes d’étirements doux ce soir : cuisses, épaules, dos. Sans forcer.',
  }),
  sleep: () => ({
    id: 'sleep',
    text: 'Écran coupé 30 minutes avant de dormir. Le muscle se construit pendant le sommeil.',
  }),
  stairs: () => ({ id: 'stairs', text: 'Prends les escaliers à chaque fois aujourd’hui.' }),
  meal: () => ({
    id: 'meal',
    text: 'Un vrai petit-déjeuner ou un goûter après les cours : ton corps a besoin d’énergie pour progresser.',
  }),
}

export const QUEST_IDS = Object.keys(QUESTS)

/** Quête du jour, stable pour une date donnée, jamais la même que la veille. */
export function makeQuest(s: State, dateKey: string): QuestRec {
  const prev = s.quests[dkey(addD(parse(dateKey), -1))]?.id
  let i = hash(dateKey + (s.profile?.name ?? '')) % QUEST_IDS.length
  if (QUEST_IDS[i] === prev) i = (i + 1) % QUEST_IDS.length
  return { ...QUESTS[QUEST_IDS[i]](s, dateKey), xp: QUEST_XP }
}

// ---------- défi de la semaine : suivi automatique avec les séances

export interface WeeklyDef {
  title: (w: WeeklyRec) => string
  unit: string
  progress: (s: State, weekKey: string, w: WeeklyRec) => number
}

const inWeek = (s: State, wk: string) => {
  const end = dkey(addD(parse(wk), 7))
  return s.hist.filter((h) => h.d >= wk && h.d < end)
}

export const WEEKLY: Record<string, WeeklyDef> = {
  reps: {
    title: (w) => `${w.goal} répétitions cette semaine`,
    unit: 'rép.',
    progress: (s, wk) => inWeek(s, wk).reduce((a, h) => a + repsOf(h), 0),
  },
  holds: {
    title: (w) => `${Math.round(w.goal / 60)} minutes de gainage tenu cette semaine`,
    unit: 's',
    progress: (s, wk) => inWeek(s, wk).reduce((a, h) => a + holdOf(h), 0),
  },
  cat: {
    title: (w) => `${w.goal} répétitions « ${CAT[w.cat ?? 'legs'][0]} » cette semaine`,
    unit: 'rép.',
    progress: (s, wk, w) =>
      inWeek(s, wk).reduce(
        (a, h) =>
          a +
          h.ex
            .filter((e) => e.c === w.cat && X[e.id]?.t === 'r')
            .reduce((b, e) => b + e.v.reduce((x, y) => x + y, 0), 0),
        0,
      ),
  },
  days: {
    title: (w) => `Bouger ${w.goal} jours différents cette semaine (même 2 minutes, ça compte)`,
    unit: 'jours',
    progress: (s, wk) => new Set(inWeek(s, wk).map((h) => h.d)).size,
  },
  quests: {
    title: (w) => `Réussir ${w.goal} quêtes du jour cette semaine`,
    unit: 'quêtes',
    progress: (s, wk) => {
      const end = dkey(addD(parse(wk), 7))
      return Object.entries(s.quests).filter(([d, q]) => d >= wk && d < end && q.done).length
    },
  },
}

const round = (n: number, step: number) => Math.max(step, Math.round(n / step) * step)

/** Défi de la semaine, calibré sur le programme actuel. */
export function makeWeekly(s: State, weekKey: string): WeeklyRec {
  const P = s.profile!
  const p = plan(s, 'full')
  const per = (pred: (c: Cat, id: string) => boolean) =>
    p.rounds *
    p.items
      .filter((it) => pred(it.c, it.id))
      .reduce((a, it) => a + it.tgt * (X[it.id].u ? 2 : 1), 0)
  const repsPer = per((_, id) => X[id].t === 'r')
  const holdPer = per((_, id) => X[id].t === 's')
  const ids = Object.keys(WEEKLY)
  const prevWeek = s.weekly[dkey(addD(parse(weekKey), -7))]?.id
  const i = hash(weekKey + P.name) % ids.length
  for (let tries = 0; tries < ids.length; tries++) {
    const id = ids[(i + tries) % ids.length]
    if (id === prevWeek) continue
    if (id === 'reps' && repsPer > 0) return { id, goal: round(repsPer * P.days.length * 1.1, 10) }
    if (id === 'holds' && holdPer > 0) return { id, goal: round(holdPer * P.days.length * 1.1, 60) }
    if (id === 'cat') {
      const cats = p.items.filter((it) => X[it.id].t === 'r').map((it) => it.c)
      if (!cats.length) continue
      const cat = cats[hash(weekKey) % cats.length]
      const it = p.items.find((x) => x.c === cat)!
      const g = p.rounds * it.tgt * (X[it.id].u ? 2 : 1) * P.days.length * 1.1
      return { id, goal: round(g, 5), cat }
    }
    if (id === 'days') return { id, goal: Math.min(7, P.days.length + 1) }
    if (id === 'quests') return { id, goal: 4 }
  }
  return { id: 'days', goal: Math.min(7, P.days.length + 1) }
}

export function weeklyStatus(s: State, weekKey: string) {
  const w = s.weekly[weekKey]
  if (!w || !WEEKLY[w.id]) return null
  const def = WEEKLY[w.id]
  const done = def.progress(s, weekKey, w)
  return { rec: w, title: def.title(w), unit: def.unit, done, goal: w.goal, met: done >= w.goal }
}

/** Nombre de défis de la semaine réussis. */
export const weeklyWins = (s: State) =>
  Object.keys(s.weekly).filter((k) => weeklyStatus(s, k)?.met).length

export const questsDone = (s: State) => Object.values(s.quests).filter((q) => q.done).length

/**
 * Prépare la quête du jour et le défi de la semaine s'ils manquent.
 * Renvoie le même objet si rien ne change.
 */
export function ensureDaily(s: State, now = new Date()): State {
  if (!s.profile) return s
  const dk = dkey(now)
  const wk = dkey(monday(now))
  if (s.quests[dk] && s.weekly[wk]) return s
  const out: State = { ...s, quests: { ...s.quests }, weekly: { ...s.weekly } }
  if (!out.quests[dk]) out.quests[dk] = makeQuest(s, dk)
  if (!out.weekly[wk]) out.weekly[wk] = makeWeekly(s, wk)
  return out
}
