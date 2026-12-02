import { describe, expect, it } from 'vitest'
import { X } from '../data/exercises'
import {
  COUNT,
  HOLD_READY,
  HOLD_SWITCH,
  INTRO,
  isHold,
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

const allSeen = () => Object.fromEntries(Object.keys(X).map((id) => [id, '2026-11-01']))

/**
 * Petit pilote de test : garde l'heure et accumule les effets.
 * Par défaut : enchaînement automatique activé (ancien comportement), exos déjà vus,
 * et on saute le décompte de départ (comme si on touchait l'écran).
 */
function driver(
  s0: State,
  kind: 'full' | 'mini' | 'just2',
  o: { auto?: boolean; seen?: boolean; intro?: boolean } = {},
) {
  const s: State = { ...s0, autoChain: o.auto ?? true, seen: (o.seen ?? true) ? allSeen() : {} }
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
  if (!o.intro) api.act({ type: 'go' })
  return api
}

/** Étape chronométrée qui ne doit jamais démarrer seule en mode manuel. */
const timedMove = (d: ReturnType<typeof driver>) =>
  d.step && (d.step.k === 'warm' || d.step.k === 'fin' || isHold(d.step))

describe('départ : c’est moi qui décide', () => {
  it('« Je suis prêt » lance un décompte 5-4-3-2-1 (voix + bips), puis le premier mouvement', () => {
    const d = driver(makeState(), 'full', { auto: false, intro: true })
    expect(d.ps.phase).toBe('intro')
    expect(remaining(d.ps)).toBe(INTRO)
    d.wait(INTRO + 0.2)
    expect(d.says().slice(0, 5)).toEqual(['5', '4', '3', '2', '1'])
    expect(d.fx.filter((e) => e.t === 'beep').length).toBeGreaterThanOrEqual(6)
    // le premier mouvement démarre directement après le décompte
    expect(d.step.k).toBe('warm')
    expect(d.ps.phase).toBeNull()
    expect(remaining(d.ps)).toBeCloseTo(25, 0)
  })

  it('sans enchaînement automatique, aucun minuteur d’exercice ne démarre avant une action', () => {
    const d = driver(makeState({ profile: { dur: 30 } }), 'full', { auto: false })
    let waits = 0
    let guard = 0
    while (d.ps.status === 'run' && guard++ < 400) {
      const s = d.step
      if (d.ps.phase === 'wait') {
        waits++
        expect(d.ps.timer).toBeNull()
        // on peut attendre longtemps : rien ne démarre tout seul
        const i = d.ps.i
        d.wait(60)
        expect(d.ps.i).toBe(i)
        expect(d.ps.timer).toBeNull()
        d.act({ type: 'go' })
        expect(d.ps.phase).toBe('count')
        d.wait(COUNT + 0.2)
        continue
      }
      if (s.k === 'set' && !isHold(s)) {
        d.act({ type: 'done' })
      } else if (d.ps.phase === 'adjust') {
        d.act({ type: 'done' })
      } else if (d.ps.timer) {
        // repos, échauffement, gainage, cardio : on laisse le chrono aller au bout
        const before = d.ps.i
        d.wait(remaining(d.ps) + 0.4)
        // en arrivant sur un mouvement chronométré, il attend « Go »
        if (d.ps.i !== before && timedMove(d) && d.ps.status === 'run') {
          expect(d.ps.phase).toBe('wait')
          expect(d.ps.timer).toBeNull()
        }
      } else {
        throw new Error(`étape bloquée : ${s.k} ${d.ps.phase}`)
      }
    }
    expect(d.ps.status).toBe('feedback')
    // 4 échauffements après le premier, les gainages, les 4 défis cardio
    const holds = d.ps.steps.filter((x) => isHold(x)).length
    expect(waits).toBeGreaterThanOrEqual(4 + holds + (d.ps.plan.fin ? 4 : 0))
  })

  it('le 3-2-1 avant un mouvement : chiffres dits et bips, puis « Go ! »', () => {
    const d = driver(makeState(), 'full', { auto: false })
    d.act({ type: 'skip' }) // passe le 1er échauffement
    expect(d.ps.phase).toBe('wait')
    d.act({ type: 'go' })
    d.wait(COUNT + 0.2)
    expect(d.says()).toEqual(['3', '2', '1', 'Go !'])
    expect(remaining(d.ps)).toBeCloseTo(25, 0)
  })

  it('le gainage attend « Go » pour chaque côté', () => {
    const d = driver(makeState({ rungs: { core: 'c4' } }), 'mini', { auto: false })
    for (let i = 0; i < 3; i++) d.act({ type: 'done' }).act({ type: 'skip' })
    expect(d.step).toMatchObject({ id: 'c4' })
    expect(d.ps).toMatchObject({ phase: 'wait', timer: null })
    d.act({ type: 'go' }).wait(COUNT + 0.2)
    expect(d.ps.phase).toBe('hold')
    d.wait(20.2)
    expect(d.ps).toMatchObject({ phase: 'wait', timer: null, side: 2 })
    expect(d.says()).toContain('Change de côté. Touche Go quand tu es prêt.')
    d.act({ type: 'go' }).wait(COUNT + 0.2)
    expect(d.says()).toContain('Deuxième côté. Go !')
  })

  it('la pause marche partout, même sans chrono', () => {
    const d = driver(makeState(), 'mini', { auto: false })
    expect(d.ps.timer).toBeNull() // série de pompes
    d.act({ type: 'pause' })
    expect(d.ps.pausedAll).toBe(true)
    d.act({ type: 'resume' })
    expect(d.ps.pausedAll).toBe(false)
    d.act({ type: 'done' }) // repos
    d.act({ type: 'pause' }).wait(20)
    expect(remaining(d.ps)).toBeCloseTo(15, 0)
  })
})

describe('écran « Découverte »', () => {
  it('avant la première série d’un exo jamais vu, puis plus jamais', () => {
    const d = driver(makeState(), 'mini', { seen: false })
    expect(d.step).toMatchObject({ k: 'set', id: 'p3' })
    expect(d.ps.phase).toBe('discover')
    expect(d.ps.timer).toBeNull()
    d.act({ type: 'done' }) // ignoré tant qu'on n'a pas compris
    expect(d.ps.sets).toBe(0)
    d.act({ type: 'understood' })
    expect(d.fx).toContainEqual({ t: 'seen', id: 'p3' })
    expect(d.ps.phase).toBeNull()
    expect(d.ps.discovered).toEqual(['p3'])
  })

  it('un exo déjà vu ne repasse pas par la découverte', () => {
    const d = driver(makeState(), 'full', { seen: false })
    // échauffement : pas d'écran découverte
    for (let i = 0; i < 5; i++) d.act({ type: 'skip' })
    expect(d.ps.phase).toBe('discover')
    d.act({ type: 'understood' }).act({ type: 'done' }) // p3, série 1
    for (let k = 0; k < 3; k++) {
      d.act({ type: 'skip' }) // repos
      expect(d.ps.phase).toBe('discover')
      d.act({ type: 'understood' })
      if (d.ps.phase === 'ready') d.act({ type: 'go' }).act({ type: 'letgo' })
      d.act({ type: 'done' })
    }
    d.act({ type: 'skip' }) // grosse pause
    expect(d.step).toMatchObject({ id: 'p3', set: 2 })
    expect(d.ps.phase).toBeNull()
  })
})

describe('séance guidée (enchaînement automatique : comportement d’avant)', () => {
  it('échauffement chronométré qui enchaîne tout seul', () => {
    const d = driver(makeState(), 'full')
    expect(d.step.k).toBe('warm')
    expect(d.says()[0]).toMatch(/25 secondes/)
    d.wait(10)
    expect(remaining(d.ps)).toBeCloseTo(15, 0)
    d.wait(15.2)
    expect(d.ps.i).toBe(1)
    expect(d.ps.timer).not.toBeNull()
    // bips 3-2-1 puis bip final
    expect(d.fx.filter((e) => e.t === 'beep' && e.f === 660)).toHaveLength(3)
    expect(d.fx.some((e) => e.t === 'beep' && e.f === 990)).toBe(true)
  })

  it('aucune attente de « Go » sur toute une séance', () => {
    const d = driver(makeState({ profile: { dur: 30 } }), 'full')
    let guard = 0
    while (d.ps.status === 'run' && guard++ < 400) {
      expect(d.ps.phase).not.toBe('wait')
      const s = d.step
      if ((s.k === 'set' && !isHold(s)) || d.ps.phase === 'adjust') d.act({ type: 'done' })
      else d.wait(remaining(d.ps) + 0.4)
    }
    expect(d.ps.status).toBe('feedback')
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
    expect(d.ps.timer).toBeNull()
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
    const d = driver(makeState({ rungs: { core: 'c4' } }), 'mini')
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
    const b = driver(makeState(), 'full', { intro: true })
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
    const d = driver(makeState(), 'just2', { auto: false })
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
