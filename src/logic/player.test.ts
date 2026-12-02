import { describe, expect, it } from 'vitest'
import {
  HOLD_READY,
  HOLD_SWITCH,
  isTimed,
  logs,
  nextWork,
  reduce,
  remaining,
  startPlayer,
  type Action,
  type Effect,
  type PlayerState,
} from './player'
import type { State } from './state'
import { makeState } from './testUtils'

/** Petit pilote de test : garde l'heure et accumule les effets. */
function driver(s: State, kind: 'full' | 'mini' | 'just2') {
  let now = 1_000_000
  const st = startPlayer(s, kind, now)
  let ps: PlayerState = st.ps
  let fx: Effect[] = st.fx
  const api = {
    get ps() {
      return ps
    },
    get fx() {
      return fx
    },
    get step() {
      return ps.steps[ps.i]
    },
    act(a: Action) {
      const r = reduce(ps, a, now, s)
      ps = r.ps
      fx = r.fx
      return api
    },
    /** avance le temps par petits pas de 200 ms, comme l'interface */
    wait(sec: number) {
      const all: Effect[] = []
      for (let t = 0; t < sec * 1000; t += 200) {
        now += 200
        api.act({ type: 'tick' })
        all.push(...fx)
      }
      fx = all
      return api
    },
    says: () => fx.filter((e) => e.t === 'say').map((e) => (e.t === 'say' ? e.text : '')),
  }
  return api
}

describe('séance guidée', () => {
  it('échauffement chronométré qui enchaîne tout seul', () => {
    const d = driver(makeState(), 'full')
    expect(d.step.k).toBe('warm')
    expect(d.says()[0]).toMatch(/25 secondes/)
    expect(isTimed(d.ps)).toBe(true)
    d.wait(10)
    expect(remaining(d.ps)).toBeCloseTo(15, 0)
    d.wait(15.2)
    expect(d.ps.i).toBe(1)
    // bips 3-2-1 puis bip final
    expect(d.fx.filter((e) => e.t === 'beep' && e.f === 660)).toHaveLength(3)
    expect(d.fx.some((e) => e.t === 'beep' && e.f === 990)).toBe(true)
  })

  it('« passer » saute l’étape, +15 s rallonge, pause gèle le chrono', () => {
    const d = driver(makeState(), 'full')
    d.act({ type: 'skip' })
    expect(d.ps.i).toBe(1)
    d.act({ type: 'add' })
    expect(remaining(d.ps)).toBeCloseTo(40, 0)
    d.act({ type: 'pause' })
    expect(d.fx).toContainEqual({ t: 'hush' })
    d.wait(30)
    expect(remaining(d.ps)).toBeCloseTo(40, 0)
    d.act({ type: 'resume' })
    d.wait(5)
    expect(remaining(d.ps)).toBeCloseTo(35, 0)
  })

  it('série en répétitions : compteur, puis repos avec l’exo suivant annoncé', () => {
    const d = driver(makeState(), 'mini')
    expect(d.step).toMatchObject({ k: 'set', id: 'p3' })
    expect(d.ps.val).toBe(8)
    expect(isTimed(d.ps)).toBe(false)
    d.act({ type: 'inc' }).act({ type: 'inc' }).act({ type: 'dec' })
    expect(d.ps.val).toBe(9)
    d.act({ type: 'done' })
    expect(d.ps.sets).toBe(1)
    expect(d.ps.log.p3.v).toEqual([9])
    expect(d.step).toMatchObject({ k: 'rest', dur: 15 })
    expect(d.says()[0]).toMatch(/Ensuite : Squat/)
    expect(nextWork(d.ps.steps, d.ps.i)).toMatchObject({ id: 'g2' })
  })

  it('« Prépare-toi » à 6 secondes de la fin du repos', () => {
    const d = driver(makeState(), 'mini')
    d.act({ type: 'done' })
    d.wait(10)
    expect(d.says()).toContain('Prépare-toi.')
  })

  it('gainage : 5 s de préparation, chrono, puis on ajuste le temps tenu', () => {
    const d = driver(makeState(), 'mini')
    // p3, repos, g2, repos, l1, repos, c2 (planche)
    d.act({ type: 'done' }).act({ type: 'skip' }).act({ type: 'done' }).act({ type: 'skip' })
    d.act({ type: 'done' }).act({ type: 'skip' })
    expect(d.step).toMatchObject({ k: 'set', id: 'c2', tgt: 20 })
    expect(d.ps.phase).toBe('ready')
    expect(remaining(d.ps)).toBe(HOLD_READY)
    d.wait(HOLD_READY + 0.2)
    expect(d.ps.phase).toBe('hold')
    expect(d.says()).toContain('Go !')
    d.wait(8)
    d.act({ type: 'letgo' })
    expect(d.ps.phase).toBe('adjust')
    expect(d.ps.val).toBe(8)
    d.act({ type: 'inc' })
    expect(d.ps.val).toBe(13)
    d.act({ type: 'done' })
    expect(d.ps.log.c2.v).toEqual([13])
    expect(d.ps.status).toBe('end')
    expect(d.ps.final).toBe('mini')
  })

  it('gainage d’un côté puis de l’autre', () => {
    const s = makeState({ rungs: { core: 'c4' } })
    const d = driver(s, 'mini')
    for (let i = 0; i < 3; i++) d.act({ type: 'done' }).act({ type: 'skip' })
    expect(d.step).toMatchObject({ id: 'c4' })
    expect(d.ps.sides).toBe(2)
    d.act({ type: 'go' }) // « Je suis prêt »
    expect(d.says()).toContain('Premier côté. Go !')
    d.wait(20.2)
    expect(d.ps.phase).toBe('switch')
    expect(d.says()).toContain('Change de côté.')
    d.wait(HOLD_SWITCH + 0.2)
    expect(d.says()).toContain('Deuxième côté. Go !')
    d.wait(5)
    d.act({ type: 'letgo' })
    expect(d.ps.held).toEqual([20, 5])
    expect(d.ps.val).toBe(5) // le côté le plus faible
  })

  it('séance complète : demande le ressenti à la fin', () => {
    const d = driver(makeState(), 'full')
    let guard = 0
    while (d.ps.status === 'run' && guard++ < 500) {
      const s = d.step
      if (s.k === 'set' && d.ps.phase === 'hold') d.act({ type: 'letgo' })
      else if (s.k === 'set' && (d.ps.phase === null || d.ps.phase === 'adjust'))
        d.act({ type: 'done' })
      else d.act({ type: 'skip' })
    }
    expect(d.ps.status).toBe('feedback')
    expect(d.ps.final).toBe('full')
    expect(logs(d.ps)).toHaveLength(4)
    expect(d.ps.sets).toBe(4 * d.ps.plan.rounds)
  })

  it('quitter : mini si au moins 4 séries, sinon « 2 minutes », sinon rien', () => {
    const a = driver(makeState(), 'mini')
    for (let i = 0; i < 3; i++) a.act({ type: 'done' }).act({ type: 'skip' })
    a.act({ type: 'quit' })
    expect(a.ps).toMatchObject({ status: 'end', final: 'warm' })
    const b = driver(makeState(), 'full')
    b.act({ type: 'quit' })
    expect(b.ps.status).toBe('closed')
    const c = driver(makeState(), 'full')
    c.act({ type: 'skip' }).act({ type: 'quit' })
    expect(c.ps.final).toBe('warm')
  })

  it('« Juste 2 minutes » : échauffement puis choix', () => {
    const d = driver(makeState(), 'just2')
    for (let i = 0; i < 5; i++) d.act({ type: 'skip' })
    expect(d.step.k).toBe('choice')
    d.act({ type: 'choose', choice: 'mini' })
    expect(d.ps.kind).toBe('mini')
    expect(d.step).toMatchObject({ k: 'set', id: 'p3' })
    expect(d.ps.j2).toBe(true)
  })

  it('« Juste 2 minutes » puis j’arrête : ça compte quand même', () => {
    const d = driver(makeState(), 'just2')
    for (let i = 0; i < 5; i++) d.act({ type: 'skip' })
    d.act({ type: 'choose', choice: 'stop' })
    expect(d.ps).toMatchObject({ status: 'end', final: 'warm' })
  })

  it('douleur : on arrête cet exercice pour le reste de la séance', () => {
    const d = driver(makeState(), 'full')
    for (let i = 0; i < 5; i++) d.act({ type: 'skip' })
    expect(d.step).toMatchObject({ k: 'set', id: 'p3' })
    const before = d.ps.steps.filter((x) => x.k === 'set').length
    d.act({ type: 'pain' })
    const sets = d.ps.steps.filter((x) => x.k === 'set')
    expect(sets.length).toBe(before - d.ps.plan.rounds)
    expect(sets.some((x) => x.k === 'set' && x.id === 'p3')).toBe(false)
    expect(d.ps.log.p3.pain).toBe(1)
    // jamais deux repos d'affilée
    for (let i = 1; i < d.ps.steps.length; i++) {
      expect(d.ps.steps[i].k === 'rest' && d.ps.steps[i - 1].k === 'rest').toBe(false)
    }
  })
})
