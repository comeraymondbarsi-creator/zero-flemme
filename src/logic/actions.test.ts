import { describe, expect, it } from 'vitest'
import {
  canUndo,
  completeQuest,
  completeSession,
  finishOnboarding,
  saveTest,
  undoLast,
  updateProfile,
} from './actions'
import { addD, dkey } from './dates'
import { ensureDaily } from './quests'
import { blank, type ExLog } from './state'
import { makeState, NOW } from './testUtils'
import { totalXP } from './xp'

const form = {
  name: '  Sam  ',
  equip: ['barre' as const],
  days: [4, 0, 2],
  dur: 15,
  goal: 'muscle' as const,
  time: '17:00',
}

describe('onboarding', () => {
  it('crée le profil et place le niveau avec le test', () => {
    const s = finishOnboarding(
      blank(NOW),
      form,
      { push: 10, knees: '', legs: 30, core: 50, pull: 2 },
      NOW,
    )
    expect(s.profile).toMatchObject({ name: 'Sam', days: [0, 2, 4], time: '17:00' })
    expect(s.prog.push).toEqual({ rung: 'p4', target: 8, fails: 0 })
    expect(s.prog.legs.rung).toBe('g3')
    expect(s.prog.core.rung).toBe('c3')
    expect(s.prog.pull.rung).toBe('l7')
    expect(s.tests).toHaveLength(1)
    expect(s.tests[0]).toMatchObject({ d: dkey(NOW), pt: 'barre', push: 10 })
    expect(s.best.push).toBe(3)
  })

  it('sans test : niveau de départ facile', () => {
    const s = finishOnboarding(blank(NOW), { ...form, equip: [] }, null, NOW)
    expect(s.prog.push.rung).toBe('p3')
    expect(s.prog.pull.rung).toBe('l1')
    expect(s.tests).toEqual([])
  })
})

describe('fin de séance', () => {
  const logs: ExLog[] = [
    { id: 'p3', c: 'push', m: 1, t: 8, v: [8, 8, 8] },
    { id: 'g2', c: 'legs', m: 1, t: 8, v: [8, 8, 8] },
    { id: 'l1', c: 'pull', m: 1, t: 8, v: [8, 8, 8] },
    { id: 'c2', c: 'core', m: 1, t: 20, v: [20, 20, 20] },
  ]

  it('séance complète : progression, XP, badges, historique', () => {
    const s = makeState()
    const { state, result } = completeSession(
      s,
      { final: 'full', logs, sets: 12, j2: false, day: 'A', t0: NOW.getTime() - 900e3 },
      'ok',
      NOW,
    )
    expect(state.hist).toHaveLength(1)
    const h = state.hist[0]
    expect(h).toMatchObject({ k: 'full', fb: 'ok', dur: 900, xp: 100, day: 'A' })
    expect(h.before).toEqual(s.prog)
    expect(state.prog.push.target).toBe(10)
    expect(result.notes.map((n) => n.c)).toEqual(['push', 'legs', 'pull', 'core'])
    expect(result.badges).toContain('first')
    expect(result.xp).toBe(100 + 25 * result.badges.length)
    expect(result.week).toEqual({ pts: 1, goal: 3 })
    expect(s.hist).toHaveLength(0) // pas de modification de l'original
  })

  it('mini-séance : pas de progression', () => {
    const s = makeState()
    const { state, result } = completeSession(
      s,
      { final: 'mini', logs, sets: 4, j2: true, day: 'A', t0: NOW.getTime() - 300e3 },
      null,
      NOW,
    )
    expect(state.prog).toEqual(s.prog)
    expect(state.hist[0]).toMatchObject({ k: 'mini', xp: 40, j2: 1 })
    expect(result.badges).toEqual(expect.arrayContaining(['first', 'lazy']))
  })

  it('« before » seulement sur la dernière séance, et annulation', () => {
    let s = makeState()
    s = completeSession(
      s,
      { final: 'full', logs, sets: 12, j2: false, day: 'A', t0: 0 },
      'ok',
      addD(NOW, -2),
    ).state
    const afterFirst = s
    s = completeSession(
      s,
      { final: 'full', logs, sets: 12, j2: false, day: 'B', t0: 0 },
      'ok',
      NOW,
    ).state
    expect(s.hist[0].before).toBeUndefined()
    expect(canUndo(s)).toBe(true)
    const u = undoLast(s)
    expect(u.hist).toHaveLength(1)
    expect(u.prog).toEqual(afterFirst.prog)
    expect(canUndo(u)).toBe(false)
    expect(totalXP(u)).toBeLessThan(totalXP(s))
  })

  it('détecte un niveau gagné', () => {
    const s = makeState()
    const { result } = completeSession(
      s,
      { final: 'full', logs, sets: 12, j2: false, day: 'A', t0: 0 },
      'ok',
      NOW,
    )
    expect(result.before.L).toBe(1)
    expect(result.levelUp).toBe(result.after.L > 1)
  })
})

describe('test du mois', () => {
  it('fait sauter des niveaux et compare au test précédent', () => {
    const s = makeState()
    s.tests.push({
      d: dkey(addD(NOW, -30)),
      push: 4,
      knees: '',
      legs: 15,
      core: 30,
      pull: 10,
      pt: 'none',
    })
    const { state, result } = saveTest(
      s,
      { push: 14, knees: '', legs: 15, core: '', pull: 12 },
      NOW,
    )
    expect(result.ups).toEqual(['p5'])
    expect(state.prog.push).toEqual({ rung: 'p5', target: 8, fails: 0 })
    expect(state.prog.core).toEqual(s.prog.core) // test vide = rien ne change
    expect(result.cmp).toEqual([
      { k: 'push', label: 'Pompes', prev: 4, cur: 14 },
      { k: 'legs', label: 'Squats', prev: 15, cur: 15 },
      { k: 'pull', label: 'Superman tenu', prev: 10, cur: 12 },
    ])
    expect(result.badges).toContain('test')
  })

  it('ne fait jamais redescendre', () => {
    const s = makeState({ rungs: { push: 'p6' } })
    const { state } = saveTest(s, { push: 1, knees: '', legs: '', core: '', pull: '' }, NOW)
    expect(state.prog.push.rung).toBe('p6')
  })
})

describe('profil', () => {
  it('sans la barre, on revient à un exo faisable', () => {
    const s = makeState({ profile: { equip: ['barre'] }, rungs: { pull: 'l8' } })
    const u = updateProfile(s, { ...s.profile!, equip: [] })
    expect(u.prog.pull.rung).toBe('l2')
  })

  it('changer d’objectif recale l’objectif dans la nouvelle fourchette', () => {
    const s = makeState({ rungs: { push: 'p4' }, targets: { push: 14 } })
    const u = updateProfile(s, { ...s.profile!, goal: 'force' })
    expect(u.prog.push.target).toBe(8)
  })
})

describe('quête du jour', () => {
  it('rapporte de l’XP une seule fois', () => {
    const s = ensureDaily(makeState(), NOW)
    const { state, result } = completeQuest(s, NOW)
    expect(result.xp).toBe(15)
    expect(state.quests[dkey(NOW)].done).toBe(NOW.getTime())
    expect(completeQuest(state, NOW).result.xp).toBe(0)
  })
})
