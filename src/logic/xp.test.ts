import { describe, expect, it } from 'vitest'
import { checkBadges, updBest } from './badges'
import { addD, dkey, weekKey } from './dates'
import { makeState, session, NOW } from './testUtils'
import { lvl, need, sessionXP, totalXP } from './xp'

describe('XP et niveaux', () => {
  it('seuils de niveau', () => {
    expect(need(1)).toBe(0)
    expect(need(2)).toBe(120)
    expect(need(3)).toBe(360)
    expect(lvl(0)).toMatchObject({ L: 1, t: 'Recrue', cur: 0, span: 120 })
    expect(lvl(119).L).toBe(1)
    expect(lvl(120)).toMatchObject({ L: 2, t: 'Apprenti', cur: 0, span: 240 })
    expect(lvl(need(7)).t).toBe('Costaud')
    expect(lvl(need(16)).t).toBe('Légende')
  })

  it('XP d’une séance', () => {
    expect(sessionXP('full', 12, 0)).toBe(100)
    expect(sessionXP('full', 12, 1)).toBe(150)
    expect(sessionXP('mini', 4, 0)).toBe(40)
    expect(sessionXP('warm', 0, 0)).toBe(5)
  })

  it('total = séances + 25 par badge + quêtes + défis de la semaine', () => {
    const s = makeState()
    s.hist.push(session(NOW, 'full', { xp: 100 }))
    s.badges.first = { d: dkey(NOW), ts: 1 }
    s.quests[dkey(NOW)] = { id: 'sleep', text: 'x', xp: 15, done: 1 }
    s.quests[dkey(addD(NOW, -1))] = { id: 'sleep', text: 'x', xp: 15 }
    expect(totalXP(s)).toBe(140)
    s.weekly[weekKey(NOW)] = { id: 'days', goal: 1 }
    expect(totalXP(s)).toBe(190)
  })
})

describe('badges', () => {
  it('premier pas, flemme battue', () => {
    const s = makeState()
    expect(checkBadges(s, NOW).newIds).toEqual([])
    s.hist.push(session(NOW, 'mini', { j2: 1 }))
    const r = checkBadges(s, NOW)
    expect(r.newIds).toEqual(expect.arrayContaining(['first', 'lazy']))
    // pas deux fois
    s.badges = r.badges
    expect(checkBadges(s, NOW).newIds).toEqual([])
  })

  it('vraies pompes quand on atteint p4 (même si on redescend ensuite)', () => {
    const s = makeState({ rungs: { push: 'p4' } })
    s.best = updBest(s)
    s.prog.push.rung = 'p3'
    s.best = updBest(s)
    expect(checkBadges(s, NOW).newIds).toContain('p4')
  })

  it('record perso', () => {
    const s = makeState()
    s.hist.push(
      session(addD(NOW, -2), 'full', { ex: [{ id: 'p3', c: 'push', m: 1, t: 8, v: [8, 8] }] }),
    )
    s.hist.push(session(NOW, 'full', { ex: [{ id: 'p3', c: 'push', m: 1, t: 8, v: [9, 8] }] }))
    expect(checkBadges(s, NOW).newIds).toContain('rec')
  })
})
