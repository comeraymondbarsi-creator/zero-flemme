import { describe, expect, it } from 'vitest'
import { addD, dkey, weekKey } from './dates'
import { ensureDaily, makeQuest, makeWeekly, QUEST_IDS, WEEKLY, weeklyStatus } from './quests'
import { makeState, session, NOW } from './testUtils'

describe('quête du jour', () => {
  it('stable pour un jour donné', () => {
    const s = makeState()
    expect(makeQuest(s, '2026-12-01')).toEqual(makeQuest(s, '2026-12-01'))
  })

  it('jamais la même que la veille', () => {
    const s = makeState()
    let d = new Date(2026, 0, 1)
    for (let i = 0; i < 60; i++) {
      const k = dkey(d)
      s.quests[k] = makeQuest(s, k)
      const prev = s.quests[dkey(addD(d, -1))]
      if (prev) expect(s.quests[k].id).not.toBe(prev.id)
      d = addD(d, 1)
    }
    // et on voit passer plusieurs quêtes différentes
    expect(new Set(Object.values(s.quests).map((q) => q.id)).size).toBeGreaterThan(5)
  })

  it('adaptée au niveau', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 10 } })
    const all = QUEST_IDS.map((_, i) => {
      // force chaque quête en changeant la date jusqu'à la trouver
      for (let j = 0; j < 400; j++) {
        const q = makeQuest(s, dkey(addD(NOW, j)))
        if (q.id === QUEST_IDS[i]) return q
      }
      return null
    })
    const push = all.find((q) => q?.id === 'maxpush')!
    expect(push.text).toContain('vise 12')
    expect(push.ex).toBe('p4')
    expect(all.every((q) => q && q.text.length > 10 && q.xp === 15)).toBe(true)
  })
})

describe('défi de la semaine', () => {
  it('objectifs réalistes', () => {
    const s = makeState()
    for (let j = 0; j < 30; j++) {
      const wk = weekKey(addD(NOW, 7 * j))
      const w = makeWeekly(s, wk)
      expect(WEEKLY[w.id]).toBeDefined()
      expect(w.goal).toBeGreaterThan(0)
      if (w.id === 'days') expect(w.goal).toBe(4)
      if (w.id === 'cat') expect(w.cat).toBeDefined()
    }
  })

  it('suivi automatique avec les séances', () => {
    const s = makeState()
    const wk = weekKey(NOW)
    s.weekly[wk] = { id: 'reps', goal: 50 }
    s.hist.push(
      session(NOW, 'full', { ex: [{ id: 'p3', c: 'push', m: 1, t: 8, v: [10, 10, 10] }] }),
    )
    expect(weeklyStatus(s, wk)).toMatchObject({ done: 30, met: false })
    s.hist.push(
      session(NOW, 'full', {
        ex: [
          { id: 'g2', c: 'legs', m: 1, t: 8, v: [10, 10] },
          { id: 'c2', c: 'core', m: 1, t: 8, v: [60] },
        ],
      }),
    )
    expect(weeklyStatus(s, wk)).toMatchObject({ done: 50, met: true })
    // la semaine d'avant ne compte pas
    s.hist.push(
      session(addD(NOW, -7), 'full', { ex: [{ id: 'p3', c: 'push', m: 1, t: 8, v: [99] }] }),
    )
    expect(weeklyStatus(s, wk)!.done).toBe(50)
  })

  it('jours différents et quêtes', () => {
    const s = makeState()
    const wk = weekKey(NOW)
    s.weekly[wk] = { id: 'days', goal: 2 }
    s.hist.push(session(addD(NOW, -1), 'warm'), session(NOW, 'mini'), session(NOW, 'full'))
    expect(weeklyStatus(s, wk)).toMatchObject({ done: 2, met: true })
    s.weekly[wk] = { id: 'quests', goal: 1 }
    s.quests[dkey(NOW)] = { id: 'sleep', text: 'x', xp: 15, done: 1 }
    expect(weeklyStatus(s, wk)!.met).toBe(true)
  })
})

describe('ensureDaily', () => {
  it('ajoute quête et défi une seule fois', () => {
    const s = makeState()
    const a = ensureDaily(s, NOW)
    expect(a).not.toBe(s)
    expect(a.quests[dkey(NOW)]).toBeDefined()
    expect(a.weekly[weekKey(NOW)]).toBeDefined()
    expect(ensureDaily(a, NOW)).toBe(a)
  })

  it('rien sans profil', () => {
    const s = makeState()
    s.profile = null
    expect(ensureDaily(s, NOW)).toBe(s)
  })
})
