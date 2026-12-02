import { describe, expect, it } from 'vitest'
import { LAD, ORDER, X } from '../data/exercises'
import {
  avail,
  defaults,
  fit,
  incr,
  lockedNext,
  nextR,
  place,
  prevR,
  pullType,
  range,
  spokenT,
  tgtTxt,
} from './exercise'

describe('catalogue', () => {
  it('chaque exercice des échelles existe et est dans la bonne catégorie', () => {
    for (const c of ORDER) for (const id of LAD[c]) expect(X[id].c).toBe(c)
    expect(Object.keys(X)).toHaveLength(34)
  })
})

describe('matériel', () => {
  it('filtre selon le matériel', () => {
    expect(avail('p4', [])).toBe(true)
    expect(avail('l3', [])).toBe(false)
    expect(avail('l3', ['sac'])).toBe(true)
    expect(avail('l9', ['barre'])).toBe(false)
    expect(avail('l9', ['barre', 'sac'])).toBe(true)
  })

  it('saute les exos impossibles dans l’échelle', () => {
    expect(nextR('pull', 'l2', [])).toBeNull()
    expect(lockedNext('pull', 'l2', [])).toBe('l3')
    expect(nextR('pull', 'l2', ['barre'])).toBe('l6')
    expect(prevR('pull', 'l6', ['barre'])).toBe('l2')
    expect(nextR('legs', 'g3', [])).toBe('g5') // g4 demande une chaise
  })

  it('fit prend le plus proche en dessous, sinon au-dessus', () => {
    expect(fit('pull', 'l8', [])).toBe('l2')
    expect(fit('legs', 'g4', [])).toBe('g3')
    expect(fit('legs', 'g4', ['chaise'])).toBe('g4')
  })

  it('type de test de tirage', () => {
    expect(pullType(['barre', 'sac'])).toBe('barre')
    expect(pullType(['table'])).toBe('table')
    expect(pullType(['sac'])).toBe('sac')
    expect(pullType([])).toBe('none')
  })
})

describe('fourchettes', () => {
  it('répétitions et secondes selon l’objectif', () => {
    expect(range('p4', 'muscle')).toEqual([8, 15])
    expect(range('c2', 'muscle')).toEqual([20, 45])
    expect(range('p4', 'force')).toEqual([5, 8])
    expect(incr('p4', 'muscle')).toBe(2)
    expect(incr('p4', 'force')).toBe(1)
    expect(incr('c2', 'force')).toBe(5)
  })

  it('textes', () => {
    expect(tgtTxt('c2', 30)).toBe('30 s')
    expect(tgtTxt('p4', 12)).toBe('12')
    expect(spokenT('g3', 10)).toBe('10 répétitions par jambe')
    expect(spokenT('c4', 20)).toBe('20 secondes par côté')
  })
})

describe('test de départ', () => {
  it('place selon les résultats', () => {
    expect(place({ push: 0, knees: 3, legs: 5, core: 10, pull: 10 }, [])).toEqual({
      push: 'p1',
      legs: 'g1',
      core: 'c1',
      pull: 'l1',
    })
    expect(place({ push: 15, legs: 30, core: 70, pull: 40 }, [])).toEqual({
      push: 'p5',
      legs: 'g3',
      core: 'c4',
      pull: 'l2',
    })
    expect(place({ push: 40, legs: 45, core: 200, pull: 12 }, ['barre', 'sac']).pull).toBe('l9')
    expect(place({ pull: 0 }, ['barre']).pull).toBe('l6')
    expect(place({ pull: 3 }, ['barre']).pull).toBe('l7')
    expect(place({ pull: 9 }, ['table']).pull).toBe('l5')
  })

  it('valeurs vides = 0', () => {
    expect(place({ push: '', knees: '', legs: '', core: '', pull: '' }, []).push).toBe('p1')
  })

  it('niveau par défaut si on passe le test', () => {
    expect(defaults([])).toEqual({ push: 'p3', legs: 'g2', core: 'c2', pull: 'l1' })
    expect(defaults(['table']).pull).toBe('l4')
    expect(defaults(['barre']).pull).toBe('l6')
  })
})
