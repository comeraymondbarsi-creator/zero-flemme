import { describe, expect, it } from 'vitest'
import { exportData, ImportError, normalize, parseImport } from './state'
import { NOW } from './testUtils'

/** Exemple de ce que donne « Copier mes données » dans la V1. */
const V1 = {
  v: 1,
  created: '2026-10-05',
  profile: {
    name: 'Léo',
    equip: ['chaise', 'sac'],
    days: [0, 2, 4],
    dur: 15,
    goal: 'muscle',
    time: '17:30',
  },
  prog: {
    push: { rung: 'p4', target: 12, fails: 0 },
    legs: { rung: 'g4', target: 10, fails: 1 },
    pull: { rung: 'l3', target: 14, fails: 0 },
    core: { rung: 'c3', target: 10, fails: 0 },
  },
  best: { push: 3, legs: 3, pull: 2, core: 2 },
  hist: [
    {
      d: '2026-10-05',
      ts: 1791190000000,
      k: 'full',
      day: 'A',
      ex: [
        { id: 'p3', c: 'push', m: 1, t: 10, v: [10, 10, 9] },
        { id: 'c2', c: 'core', m: 1, t: 25, v: [25, 25] },
      ],
      fb: 'ok',
      dur: 840,
      ups: [],
      xp: 80,
    },
    {
      d: '2026-10-07',
      ts: 1791360000000,
      k: 'mini',
      day: 'A',
      ex: [],
      fb: null,
      dur: 300,
      ups: [],
      xp: 40,
      j2: 1,
      before: {
        push: { rung: 'p4', target: 12, fails: 0 },
        legs: { rung: 'g4', target: 10, fails: 1 },
        pull: { rung: 'l3', target: 14, fails: 0 },
        core: { rung: 'c3', target: 10, fails: 0 },
      },
    },
  ],
  tests: [{ d: '2026-10-05', push: 7, knees: '', legs: 22, core: 40, pull: 10, pt: 'sac' }],
  badges: {
    first: { d: '2026-10-05', ts: 1791190000000 },
    lazy: { d: '2026-10-07', ts: 1791360000000 },
  },
  voice: false,
  at: 1791360000000,
}

describe('import des données de la V1', () => {
  it('accepte le JSON de « Copier mes données »', () => {
    const s = parseImport(JSON.stringify(V1), NOW)
    expect(s.profile).toEqual(V1.profile)
    expect(s.prog).toEqual(V1.prog)
    expect(s.hist).toHaveLength(2)
    expect(s.hist[0].ex[0]).toEqual({ id: 'p3', c: 'push', m: 1, t: 10, v: [10, 10, 9] })
    expect(s.hist[1].j2).toBe(1)
    expect(s.hist[1].before).toBeDefined()
    expect(s.tests[0]).toEqual(V1.tests[0])
    expect(Object.keys(s.badges)).toEqual(['first', 'lazy'])
    expect(s.voice).toBe(false)
    expect(s.created).toBe('2026-10-05')
    // champs V2 ajoutés avec des valeurs par défaut
    expect(s.quests).toEqual({})
    expect(s.theme).toBe('auto')
  })

  it('accepte aussi le texte avec des espaces ou des ``` autour', () => {
    expect(parseImport('\n```json\n' + JSON.stringify(V1) + '\n```\n', NOW).profile?.name).toBe(
      'Léo',
    )
  })

  it('relit son propre export', () => {
    const s = parseImport(JSON.stringify(V1), NOW)
    const again = parseImport(exportData(s), NOW)
    expect(again).toEqual(s)
  })

  it('refuse proprement ce qui n’est pas lisible', () => {
    expect(() => parseImport('', NOW)).toThrow(ImportError)
    expect(() => parseImport('{"a":', NOW)).toThrow(/pas lisible/)
    expect(() => parseImport('{"a":1}', NOW)).toThrow(/pas des données/)
    expect(() => parseImport('{"profile":null,"hist":[]}', NOW)).toThrow(/vides/)
  })
})

describe('normalize', () => {
  it('répare les données abîmées', () => {
    const s = normalize(
      {
        profile: {
          name: '',
          equip: ['laser', 'barre'],
          days: [9, 2, 2, 0],
          dur: 'x',
          goal: '??',
          time: 'midi',
        },
        prog: { push: { rung: 'zz', target: 5 }, legs: { rung: 'p1', target: 5 } },
        hist: [
          { d: 'hier' },
          { d: '2026-11-02', k: 'full', ex: [{ id: 'p4', c: 'push', v: [1, 'a'] }] },
        ],
        tests: 'non',
      },
      NOW,
    )
    expect(s.profile).toEqual({
      name: 'champion',
      equip: ['barre'],
      days: [0, 2],
      dur: 15,
      goal: 'muscle',
      time: '17:30',
    })
    expect(s.prog.push.rung).toBe('p3') // défaut
    expect(s.prog.legs.rung).toBe('g2') // p1 n'est pas un exo de jambes
    expect(s.prog.pull.rung).toBe('l6') // barre
    expect(s.hist).toHaveLength(1)
    expect(s.hist[0].ex[0].v).toEqual([1, 0])
    expect(s.tests).toEqual([])
  })

  it('ne garde « before » que sur la dernière séance', () => {
    const b = V1.hist[1].before
    const s = normalize({ ...V1, hist: [{ ...V1.hist[0], before: b }, V1.hist[1]] }, NOW)
    expect(s.hist[0].before).toBeUndefined()
    expect(s.hist[1].before).toBeDefined()
  })

  it('n’importe quoi donne un état vide valide', () => {
    expect(normalize(null, NOW).profile).toBeNull()
    expect(normalize([1, 2], NOW).hist).toEqual([])
  })
})

describe('migration V2.1 (version 3)', () => {
  it('une sauvegarde V1 garde tout et reçoit les nouveaux réglages', () => {
    const s = parseImport(JSON.stringify(V1), NOW)
    expect(s.v).toBe(3)
    expect(s.autoChain).toBe(false)
    // l'exo déjà fait dans l'historique est déjà « découvert »
    expect(Object.keys(s.seen)).toEqual(['p3', 'c2'])
    expect(s.seen.p3).toBe('2026-10-05')
  })

  it('garde le réglage et les exos vus d’une sauvegarde V2.1', () => {
    const s = normalize(
      { ...V1, autoChain: true, seen: { p4: '2026-11-01', zz: '2026-11-01' } },
      NOW,
    )
    expect(s.autoChain).toBe(true)
    expect(s.seen).toEqual({ p4: '2026-11-01' })
  })

  it('un état neuf : enchaînement automatique désactivé, rien de vu', () => {
    const s = normalize({}, NOW)
    expect(s.autoChain).toBe(false)
    expect(s.seen).toEqual({})
  })
})
