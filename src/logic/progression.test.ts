import { describe, expect, it } from 'vitest'
import { evaluate } from './progression'
import type { ExLog } from './state'
import { makeState } from './testUtils'

const log = (id: string, c: ExLog['c'], v: number[], m: 0 | 1 = 1): ExLog => ({ id, c, m, t: 0, v })

describe('progression automatique', () => {
  it('toutes les séries réussies : l’objectif monte d’un pas', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 10 } })
    const r = evaluate(s.prog, [log('p4', 'push', [10, 10, 11])], 'ok', s.profile!)
    expect(r.prog.push.target).toBe(12)
    expect(r.ups).toEqual([])
  })

  it('« trop facile » : deux pas', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 10 } })
    const r = evaluate(s.prog, [log('p4', 'push', [10, 10])], 'easy', s.profile!)
    expect(r.prog.push.target).toBe(14)
  })

  it('« trop dur » : l’objectif baisse et compte un échec, même si réussi', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 12 } })
    const r = evaluate(s.prog, [log('p4', 'push', [12, 12])], 'hard', s.profile!)
    expect(r.prog.push.target).toBe(10)
    expect(r.prog.push.fails).toBe(1)
  })

  it('une série nettement ratée compte un échec, l’objectif ne bouge pas', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 12 } })
    const r = evaluate(s.prog, [log('p4', 'push', [12, 9])], 'ok', s.profile!)
    expect(r.prog.push).toMatchObject({ target: 12, fails: 1 })
    // un tout petit raté (dans la tolérance) ne compte pas
    const r2 = evaluate(s.prog, [log('p4', 'push', [12, 11])], 'ok', s.profile!)
    expect(r2.prog.push).toMatchObject({ target: 12, fails: 0 })
  })

  it('deux échecs : l’objectif redescend', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 12 } })
    s.prog.push.fails = 1
    const r = evaluate(s.prog, [log('p4', 'push', [6, 5])], 'ok', s.profile!)
    expect(r.prog.push).toMatchObject({ target: 10, fails: 0 })
  })

  it('deux échecs en bas de la fourchette : on redescend d’un exercice', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 8 } })
    s.prog.push.fails = 1
    const r = evaluate(s.prog, [log('p4', 'push', [3, 2])], 'ok', s.profile!)
    expect(r.prog.push.rung).toBe('p3')
    expect(r.prog.push.target).toBe(11) // 15 - 2 × 2
    expect(r.downs).toEqual(['p3'])
  })

  it('au bout de la fourchette : l’exo suivant se débloque', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 15 } })
    const r = evaluate(s.prog, [log('p4', 'push', [15, 15, 16])], 'ok', s.profile!)
    expect(r.prog.push).toMatchObject({ rung: 'p5', target: 8, fails: 0 })
    expect(r.ups).toEqual(['p5'])
  })

  it('gainage : pas de 5 secondes', () => {
    const s = makeState({ rungs: { core: 'c2' }, targets: { core: 30 } })
    const r = evaluate(s.prog, [log('c2', 'core', [30, 32])], 'ok', s.profile!)
    expect(r.prog.core.target).toBe(35)
  })

  it('au sommet de l’échelle, l’objectif continue de monter', () => {
    const s = makeState({ rungs: { push: 'p8' }, targets: { push: 15 } })
    const r = evaluate(s.prog, [log('p8', 'push', [15, 15])], 'ok', s.profile!)
    expect(r.prog.push).toMatchObject({ rung: 'p8', target: 17 })
  })

  it('ignore les séries « volume », les douleurs et les exos qui ne sont plus actuels', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 10 } })
    const r = evaluate(
      s.prog,
      [
        log('p3', 'push', [20, 20], 0),
        log('p4', 'push', [10], 1),
        { ...log('g2', 'legs', [30]), pain: 1 },
      ],
      'ok',
      s.profile!,
    )
    expect(r.prog.push.target).toBe(12)
    expect(r.prog.legs.target).toBe(s.prog.legs.target)
  })

  it('ne modifie pas l’objet d’origine', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 10 } })
    evaluate(s.prog, [log('p4', 'push', [10])], 'ok', s.profile!)
    expect(s.prog.push.target).toBe(10)
  })
})
