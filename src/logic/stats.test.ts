import { describe, expect, it } from 'vitest'
import { addD } from './dates'
import { newRecords, records, repsPerWeek, totalMinutes, totalReps } from './stats'
import { makeState, session, NOW } from './testUtils'

describe('statistiques', () => {
  const s = makeState()
  s.hist.push(
    session(addD(NOW, -8), 'full', {
      dur: 600,
      ex: [
        { id: 'p3', c: 'push', m: 1, t: 8, v: [8, 9] },
        { id: 'c2', c: 'core', m: 1, t: 20, v: [20, 25] },
      ],
    }),
    session(NOW, 'full', { dur: 660, ex: [{ id: 'p3', c: 'push', m: 1, t: 8, v: [10, 8] }] }),
  )

  it('totaux', () => {
    expect(totalReps(s)).toBe(35)
    expect(totalMinutes(s)).toBe(21)
  })

  it('répétitions par semaine', () => {
    const rows = repsPerWeek(s, NOW, 3)
    expect(rows.map((r) => r.reps)).toEqual([0, 17, 18])
  })

  it('records', () => {
    expect(records(s.hist)).toEqual({
      p3: { v: 10, d: s.hist[1].d },
      c2: { v: 25, d: s.hist[0].d },
    })
    expect(newRecords([s.hist[0]], s.hist[1])).toEqual([{ id: 'p3', v: 10, prev: 9 }])
    expect(newRecords([], s.hist[0])).toEqual([])
  })
})
