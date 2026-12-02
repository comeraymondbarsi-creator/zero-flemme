import {
  GOALS,
  LAD,
  X,
  type Cat,
  type Equip,
  type Exercise,
  type GoalId,
  type PullTest,
} from '../data/exercises'

/** L'exercice est-il faisable avec ce matériel ? */
export const avail = (id: string, eq: readonly string[]) =>
  X[id].eq
    .split(',')
    .filter(Boolean)
    .every((e) => eq.includes(e))

/** Fourchette [min, max] de l'exercice pour cet objectif. */
export const range = (id: string, goal: GoalId): [number, number] =>
  X[id].t === 's' ? GOALS[goal].s : GOALS[goal].r

/** Pas d'augmentation de l'objectif. */
export const incr = (id: string, goal: GoalId) =>
  X[id].t === 's' ? 5 : range(id, goal)[1] <= 10 ? 1 : 2

export const nextR = (c: Cat, id: string, eq: readonly string[]) => {
  const L = LAD[c]
  for (let j = L.indexOf(id) + 1; j < L.length; j++) if (avail(L[j], eq)) return L[j]
  return null
}

export const prevR = (c: Cat, id: string, eq: readonly string[]) => {
  const L = LAD[c]
  for (let j = L.indexOf(id) - 1; j >= 0; j--) if (avail(L[j], eq)) return L[j]
  return null
}

/** Prochain exercice bloqué faute de matériel. */
export const lockedNext = (c: Cat, id: string, eq: readonly string[]) => {
  const L = LAD[c]
  for (let j = L.indexOf(id) + 1; j < L.length; j++) if (!avail(L[j], eq)) return L[j]
  return null
}

/** Exercice faisable le plus proche (en dessous d'abord, sinon au-dessus). */
export function fit(c: Cat, id: string, eq: readonly string[]) {
  const L = LAD[c]
  const i = Math.max(0, L.indexOf(id))
  for (let j = i; j >= 0; j--) if (avail(L[j], eq)) return L[j]
  for (let j = i + 1; j < L.length; j++) if (avail(L[j], eq)) return L[j]
  return L[0]
}

export const uniS = (x: Exercise) => (x.u ? (x.c === 'legs' ? ' par jambe' : ' par côté') : '')
export const tgtTxt = (id: string, v: number) => (X[id].t === 's' ? `${v} s` : String(v))
export const spokenT = (id: string, v: number) =>
  `${v}${X[id].t === 's' ? ' secondes' : ' répétitions'}${uniS(X[id])}`

export const pullType = (eq: readonly string[]): PullTest =>
  eq.includes('barre')
    ? 'barre'
    : eq.includes('table')
      ? 'table'
      : eq.includes('sac')
        ? 'sac'
        : 'none'

export interface TestInput {
  push?: number | ''
  knees?: number | ''
  legs?: number | ''
  core?: number | ''
  pull?: number | ''
}

/** Placement de niveau à partir du test de départ (V1 : place). */
export function place(t: TestInput, eq: readonly Equip[]): Record<Cat, string> {
  const n = Number(t.push) || 0
  const k = Number(t.knees) || 0
  const sq = Number(t.legs) || 0
  const pl = Number(t.core) || 0
  const pu = Number(t.pull) || 0
  const pt = pullType(eq)
  const p =
    n === 0
      ? k < 5
        ? 'p1'
        : k < 12
          ? 'p2'
          : 'p3'
      : n < 5
        ? 'p3'
        : n < 13
          ? 'p4'
          : n < 23
            ? 'p5'
            : n < 36
              ? 'p6'
              : 'p7'
  const g = sq < 10 ? 'g1' : sq < 25 ? 'g2' : sq < 40 ? 'g3' : 'g4'
  const c =
    pl < 20 ? 'c1' : pl < 45 ? 'c2' : pl < 60 ? 'c3' : pl < 90 ? 'c4' : pl < 120 ? 'c5' : 'c6'
  const l =
    pt === 'barre'
      ? pu === 0
        ? 'l6'
        : pu < 5
          ? 'l7'
          : pu >= 10 && eq.includes('sac')
            ? 'l9'
            : 'l8'
      : pt === 'table'
        ? pu < 8
          ? 'l4'
          : 'l5'
        : pt === 'sac'
          ? 'l3'
          : pu < 30
            ? 'l1'
            : 'l2'
  return { push: p, legs: g, core: c, pull: l }
}

/** Niveau de départ si on passe le test. */
export function defaults(eq: readonly Equip[]): Record<Cat, string> {
  const pt = pullType(eq)
  return {
    push: 'p3',
    legs: 'g2',
    core: 'c2',
    pull: pt === 'barre' ? 'l6' : pt === 'table' ? 'l4' : pt === 'sac' ? 'l3' : 'l1',
  }
}

/** Position (1 = le plus facile) dans l'échelle. */
export const levelIn = (c: Cat, id: string) => LAD[c].indexOf(id) + 1
