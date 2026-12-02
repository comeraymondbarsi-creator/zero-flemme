import { X } from '../data/exercises'
import { incr, nextR, prevR, range } from './exercise'
import { clone, type ExLog, type Feedback, type ProgMap, type Profile } from './state'

export interface EvalResult {
  prog: ProgMap
  /** exercices débloqués */
  ups: string[]
  /** exercices redescendus d'un cran */
  downs: string[]
}

/**
 * Progression automatique (V1 : evalEx), appliquée aux exos principaux d'une séance complète.
 * - toutes les séries réussies (et pas « trop dur ») : l'objectif monte (2 pas si « trop facile ») ;
 * - « trop dur » ou une série nettement ratée : un échec ; « trop dur » baisse l'objectif ;
 * - 2 échecs : l'objectif baisse, ou on redescend d'un exercice si on est en bas de la fourchette ;
 * - objectif au-dessus de la fourchette : l'exercice suivant se débloque.
 */
export function evaluate(
  prog0: ProgMap,
  logs: ExLog[],
  fb: Feedback | null,
  profile: Profile,
): EvalResult {
  const prog = clone(prog0)
  const ups: string[] = []
  const downs: string[] = []
  const eq = profile.equip
  const goal = profile.goal
  for (const e of logs) {
    const pr = prog[e.c]
    if (!e.m || e.pain || !pr || e.id !== pr.rung || !e.v.length) continue
    const [mn, mx] = range(e.id, goal)
    const inc = incr(e.id, goal)
    const tol = X[e.id].t === 's' ? 5 : 2
    const hit = e.v.every((v) => v >= pr.target)
    const miss = e.v.some((v) => v < pr.target - tol)
    if (hit && fb !== 'hard') {
      pr.target += (fb === 'easy' ? 2 : 1) * inc
      pr.fails = 0
    } else if (fb === 'hard' || miss) {
      pr.fails = (pr.fails || 0) + 1
      if (fb === 'hard') pr.target = Math.max(mn, pr.target - inc)
      if (pr.fails >= 2) {
        pr.fails = 0
        if (pr.target > mn) pr.target = Math.max(mn, pr.target - inc)
        else {
          const pv = prevR(e.c, pr.rung, eq)
          if (pv) {
            pr.rung = pv
            const r = range(pv, goal)
            pr.target = Math.max(r[0], r[1] - 2 * incr(pv, goal))
            downs.push(pv)
          }
        }
      }
    }
    if (pr.target > mx) {
      const nx = nextR(e.c, pr.rung, eq)
      if (nx) {
        pr.rung = nx
        pr.target = range(nx, goal)[0]
        pr.fails = 0
        ups.push(nx)
      }
    }
  }
  return { prog, ups, downs }
}
