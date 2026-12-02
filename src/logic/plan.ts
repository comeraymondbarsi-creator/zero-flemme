import { FIN, GOALS, ORDER, WU, X, type Cat, type Equip } from '../data/exercises'
import { prevR, range } from './exercise'
import type { State } from './state'

export type PlanKind = 'full' | 'mini'

export interface PlanItem {
  c: Cat
  id: string
  tgt: number
  /** false = séance volume : on reprend l'exo d'avant */
  main: boolean
}

export interface Plan {
  kind: PlanKind
  /** A = force, B = volume */
  day: 'A' | 'B'
  items: PlanItem[]
  rounds: number
  warm: boolean
  fin: boolean
  /** durée estimée en secondes */
  est: number
}

export type Step =
  | { k: 'warm'; id: string; n: string; how: string; dur: number; i: number; of: number }
  | { k: 'set'; c: Cat; id: string; tgt: number; main: boolean; set: number; of: number }
  | { k: 'rest'; dur: number; big?: boolean }
  | { k: 'fin'; id: string; n: string; how: string; dur: number; i: number; of: number }
  | { k: 'choice' }

export const WARM_STEPS = 5
export const WARM_DUR = 25
export const FIN_DUR = 30

/** Plan de la séance du jour (V1 : plan). */
export function plan(s: State, kind: PlanKind): Plan {
  const P = s.profile!
  const g = GOALS[P.goal]
  const fulls = s.hist.filter((h) => h.k === 'full').length
  const day: 'A' | 'B' = kind === 'mini' ? 'A' : fulls % 2 ? 'B' : 'A'
  const items: PlanItem[] = ORDER.map((c) => {
    const pr = s.prog[c]
    let id = pr.rung
    let tgt = pr.target
    let main = true
    if (day === 'B') {
      const pv = prevR(c, id, P.equip)
      if (pv) {
        id = pv
        tgt = range(pv, P.goal)[1]
        main = false
      }
    }
    return { c, id, tgt, main }
  })
  const work = (it: PlanItem) => {
    const x = X[it.id]
    return (x.t === 's' ? it.tgt : it.tgt * 3) * (x.u ? 2 : 1) + 10
  }
  const r1 = kind === 'mini' ? 15 : g.r1
  const roundT = items.reduce((a, it) => a + work(it) + r1, 0) - r1 + g.r2
  let rounds = 1
  let warm = false
  let fin = false
  let est: number
  if (kind === 'mini') {
    est = roundT - g.r2
  } else {
    warm = true
    const av = P.dur * 60 - WARM_STEPS * WARM_DUR
    rounds = Math.max(2, Math.min(5, Math.floor(av / roundT)))
    fin = av - rounds * roundT >= 180
    est = WARM_STEPS * WARM_DUR + rounds * roundT - g.r2 + (fin ? 45 + 4 * FIN_DUR + 3 * 15 : 0)
  }
  return { kind, day, items, rounds, warm, fin, est }
}

/** Échauffement : 5 mouvements de 25 s, qui tournent d'une séance à l'autre. */
export function warmSteps(histLen: number): Step[] {
  const st: Step[] = []
  const o = (histLen * 3) % WU.length
  for (let i = 0; i < WARM_STEPS; i++) {
    const w = WU[(o + i) % WU.length]
    st.push({ k: 'warm', id: w.id, n: w.n, how: w.how, dur: WARM_DUR, i: i + 1, of: WARM_STEPS })
  }
  return st
}

/** Séries, repos et défi cardio final. */
export function mainSteps(p: Plan, s: State): Step[] {
  const g = GOALS[s.profile!.goal]
  const st: Step[] = []
  const r1 = p.kind === 'mini' ? 15 : g.r1
  for (let r = 1; r <= p.rounds; r++) {
    p.items.forEach((it, j) => {
      st.push({ k: 'set', c: it.c, id: it.id, tgt: it.tgt, main: it.main, set: r, of: p.rounds })
      if (j < p.items.length - 1) st.push({ k: 'rest', dur: r1 })
      else if (r < p.rounds) st.push({ k: 'rest', dur: g.r2, big: true })
    })
  }
  if (p.fin) {
    st.push({ k: 'rest', dur: 45, big: true })
    const n = s.hist.length
    for (let i = 0; i < 4; i++) {
      const f = FIN[(n + (i % 2)) % FIN.length]
      st.push({ k: 'fin', id: f.id, n: f.n, how: f.how, dur: FIN_DUR, i: i + 1, of: 4 })
      if (i < 3) st.push({ k: 'rest', dur: 15 })
    }
  }
  return st
}

/** Toutes les étapes d'une séance au lancement. */
export function buildSteps(
  s: State,
  kind: 'full' | 'mini' | 'just2',
): { plan: Plan; steps: Step[] } {
  const p = plan(s, kind === 'just2' ? 'full' : kind)
  if (kind === 'just2') return { plan: p, steps: [...warmSteps(s.hist.length), { k: 'choice' }] }
  return { plan: p, steps: [...(p.warm ? warmSteps(s.hist.length) : []), ...mainSteps(p, s)] }
}

/** Matériel nécessaire pour une liste d'exercices (pour l'écran « Prépare-toi »). */
export function equipFor(ids: string[]): Equip[] {
  const out = new Set<Equip>()
  for (const id of ids) for (const e of X[id]?.eq.split(',') ?? []) if (e) out.add(e as Equip)
  return [...out]
}
