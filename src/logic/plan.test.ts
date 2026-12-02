import { describe, expect, it } from 'vitest'
import { buildSteps, equipFor, mainSteps, plan, warmSteps } from './plan'
import { makeState, session, NOW } from './testUtils'

describe('plan de séance', () => {
  it('séance force (A) avec les exos actuels', () => {
    const s = makeState()
    const p = plan(s, 'full')
    expect(p.day).toBe('A')
    expect(p.items.map((i) => i.id)).toEqual(['p3', 'g2', 'l1', 'c2'])
    expect(p.items.every((i) => i.main)).toBe(true)
    expect(p.warm).toBe(true)
    expect(p.rounds).toBeGreaterThanOrEqual(2)
    expect(p.rounds).toBeLessThanOrEqual(5)
  })

  it('alterne force / volume : en volume on reprend l’exo d’avant au max de la fourchette', () => {
    const s = makeState()
    s.hist.push(session(NOW))
    const p = plan(s, 'full')
    expect(p.day).toBe('B')
    const push = p.items[0]
    expect(push).toMatchObject({ id: 'p2', tgt: 15, main: false })
    // l1 n'a pas d'exo avant : on le garde en principal
    expect(p.items[2]).toMatchObject({ id: 'l1', main: true })
  })

  it('plus de temps = plus de tours (max 5), au moins 2', () => {
    const short = plan(makeState({ profile: { dur: 10 } }), 'full')
    const long = plan(makeState({ profile: { dur: 30 } }), 'full')
    expect(short.rounds).toBe(2)
    expect(long.rounds).toBeGreaterThan(short.rounds)
    expect(long.rounds).toBeLessThanOrEqual(5)
  })

  it('défi cardio final s’il reste au moins 3 minutes', () => {
    const p = plan(makeState({ profile: { dur: 30 } }), 'full')
    const steps = mainSteps(p, makeState({ profile: { dur: 30 } }))
    if (p.fin) expect(steps.filter((s) => s.k === 'fin')).toHaveLength(4)
    else expect(steps.some((s) => s.k === 'fin')).toBe(false)
  })

  it('mode flemme : 1 tour, repos courts, pas d’échauffement', () => {
    const s = makeState()
    const p = plan(s, 'mini')
    expect(p).toMatchObject({ rounds: 1, warm: false, fin: false, day: 'A' })
    const steps = mainSteps(p, s)
    expect(steps.filter((x) => x.k === 'set')).toHaveLength(4)
    expect(steps.filter((x) => x.k === 'rest').every((x) => x.k === 'rest' && x.dur === 15)).toBe(
      true,
    )
  })

  it('structure : repos entre exos, grosse pause entre tours', () => {
    const s = makeState()
    const p = plan(s, 'full')
    const steps = mainSteps(p, s).filter((x) => x.k !== 'fin')
    const sets = steps.filter((x) => x.k === 'set')
    expect(sets).toHaveLength(4 * p.rounds)
    const bigs = steps.filter((x) => x.k === 'rest' && x.big)
    expect(bigs.length).toBeGreaterThanOrEqual(p.rounds - 1)
    expect(steps[0].k).toBe('set')
  })

  it('l’échauffement tourne d’une séance à l’autre', () => {
    const a = warmSteps(0).map((s) => (s.k === 'warm' ? s.id : ''))
    const b = warmSteps(1).map((s) => (s.k === 'warm' ? s.id : ''))
    expect(a).toHaveLength(5)
    expect(a).not.toEqual(b)
  })

  it('« Juste 2 minutes » = échauffement puis choix', () => {
    const { steps } = buildSteps(makeState(), 'just2')
    expect(steps).toHaveLength(6)
    expect(steps[5].k).toBe('choice')
    const total = steps.reduce((a, s) => a + (s.k === 'warm' ? s.dur : 0), 0)
    expect(total).toBe(125)
  })

  it('l’estimation colle à peu près à la durée choisie', () => {
    for (const dur of [10, 15, 20, 30]) {
      const p = plan(makeState({ profile: { dur } }), 'full')
      expect(p.est / 60).toBeLessThan(dur + 6)
    }
  })
})

describe('matériel à préparer', () => {
  it('seulement ce dont la séance a besoin', () => {
    expect(equipFor(['p4', 'g2', 'l1', 'c2'])).toEqual([])
    expect(equipFor(['p4', 'g4', 'l9', 'c8'])).toEqual(['chaise', 'barre', 'sac'])
  })
})
