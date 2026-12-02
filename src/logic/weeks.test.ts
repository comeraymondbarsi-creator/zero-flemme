import { describe, expect, it } from 'vitest'
import { addD, dkey, monday } from './dates'
import { makeState, session, NOW } from './testUtils'
import { missed, missedDays, nS, retestDue, weeks } from './weeks'

/** Remplit une semaine (lundi donné) avec n séances complètes. */
function fill(s: ReturnType<typeof makeState>, mon: Date, n: number, k: 'full' | 'mini' = 'full') {
  for (let i = 0; i < n; i++) s.hist.push(session(addD(mon, i * 2), k))
}

describe('semaines réussies et jokers', () => {
  const mon = monday(NOW)

  it('compte la série de semaines réussies', () => {
    const s = makeState({ created: addD(mon, -21) })
    fill(s, addD(mon, -21), 3)
    fill(s, addD(mon, -14), 3)
    fill(s, addD(mon, -7), 3)
    const w = weeks(s, NOW)
    expect(w.streak).toBe(3)
    expect(w.best).toBe(3)
    expect(w.list.at(-1)!.st).toBe('cur')
  })

  it('une mini compte pour une demi-séance', () => {
    const s = makeState({ created: addD(mon, -7) })
    fill(s, addD(mon, -7), 2)
    s.hist.push(session(addD(mon, -1), 'mini'))
    s.hist.push(session(addD(mon, -2), 'mini'))
    expect(weeks(s, NOW).list[0]).toMatchObject({ pts: 3, st: 'ok' })
    s.hist.push(session(addD(mon, 0), 'warm'))
    expect(weeks(s, NOW).pts).toBe(0)
  })

  it('3 semaines réussies donnent un joker qui sauve une semaine ratée', () => {
    const start = addD(mon, -35)
    const s = makeState({ created: start })
    fill(s, start, 3)
    fill(s, addD(start, 7), 3)
    fill(s, addD(start, 14), 3)
    // semaine 4 ratée (1 séance), semaine 5 réussie
    fill(s, addD(start, 21), 1)
    fill(s, addD(start, 28), 3)
    const w = weeks(s, NOW)
    expect(w.list.map((x) => x.st)).toEqual(['ok', 'ok', 'ok', 'joker', 'ok', 'cur'])
    expect(w.streak).toBe(4)
    expect(w.jokers).toBe(0)
  })

  it('sans joker, une semaine ratée casse la série', () => {
    const start = addD(mon, -21)
    const s = makeState({ created: start })
    fill(s, start, 3)
    fill(s, addD(start, 7), 1)
    fill(s, addD(start, 14), 3)
    const w = weeks(s, NOW)
    expect(w.list.map((x) => x.st)).toEqual(['ok', 'miss', 'ok', 'cur'])
    expect(w.streak).toBe(1)
    expect(w.best).toBe(1)
  })

  it('la première semaine (incomplète) ne casse rien', () => {
    const s = makeState({ created: addD(mon, -3) })
    expect(weeks(s, NOW).list[0].st).toBe('first')
  })

  it('2 jokers maximum', () => {
    const start = addD(mon, -70)
    const s = makeState({ created: start })
    for (let i = 0; i < 10; i++) fill(s, addD(start, 7 * i), 3)
    expect(weeks(s, NOW).jokers).toBe(2)
  })
})

describe('jamais deux fois de suite', () => {
  it('repère le dernier jour prévu raté', () => {
    // NOW = mardi ; jours prévus lun/mer/ven ; rien fait lundi
    const s = makeState()
    s.hist.push(session(addD(NOW, -4))) // vendredi d'avant
    const m = missed(s, NOW)
    expect(m && dkey(m)).toBe(dkey(addD(NOW, -1)))
    expect(missedDays(s, NOW)).toHaveLength(1)
  })

  it('deux jours prévus ratés d’affilée', () => {
    const s = makeState()
    s.hist.push(session(addD(NOW, -6))) // mercredi d'avant
    expect(missedDays(s, NOW)).toHaveLength(2)
  })

  it('rien si la séance du jour est faite', () => {
    const s = makeState()
    s.hist.push(session(NOW))
    expect(missed(s, NOW)).toBeNull()
  })

  it('un « 2 minutes » ne compte pas comme séance', () => {
    const s = makeState()
    s.hist.push(session(addD(NOW, -1), 'warm'))
    expect(missed(s, NOW)).not.toBeNull()
    expect(nS(s)).toBe(0)
  })
})

describe('test du mois', () => {
  it('premier test 3 jours après le début, puis toutes les 4 semaines', () => {
    const s = makeState({ created: addD(NOW, -2) })
    expect(retestDue(s, NOW)).toBeNull()
    s.created = dkey(addD(NOW, -3))
    expect(retestDue(s, NOW)).toBe('first')
    s.tests.push({
      d: dkey(addD(NOW, -27)),
      push: 1,
      knees: '',
      legs: 1,
      core: 1,
      pull: 1,
      pt: 'none',
    })
    expect(retestDue(s, NOW)).toBeNull()
    s.tests[0].d = dkey(addD(NOW, -28))
    expect(retestDue(s, NOW)).toBe('month')
  })
})
