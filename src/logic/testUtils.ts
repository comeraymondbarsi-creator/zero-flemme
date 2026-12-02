import { ORDER, type Cat } from '../data/exercises'
import { addD, dkey } from './dates'
import { range } from './exercise'
import { blank, type HistEntry, type Profile, type State } from './state'

/** Mardi 1er décembre 2026, 18 h. */
export const NOW = new Date(2026, 11, 1, 18, 0, 0)

export function makeState(
  opts: {
    profile?: Partial<Profile>
    rungs?: Partial<Record<Cat, string>>
    targets?: Partial<Record<Cat, number>>
    created?: Date
    now?: Date
  } = {},
): State {
  const now = opts.now ?? NOW
  const s = blank(now)
  s.created = dkey(opts.created ?? addD(now, -14))
  s.profile = {
    name: 'Test',
    equip: [],
    days: [0, 2, 4],
    dur: 15,
    goal: 'muscle',
    time: '17:30',
    ...opts.profile,
  }
  const rungs: Record<Cat, string> = {
    push: 'p3',
    legs: 'g2',
    pull: 'l1',
    core: 'c2',
    ...opts.rungs,
  }
  s.prog = {} as State['prog']
  for (const c of ORDER) {
    const id = rungs[c]
    s.prog[c] = { rung: id, target: opts.targets?.[c] ?? range(id, s.profile.goal)[0], fails: 0 }
  }
  return s
}

export function session(
  d: Date,
  k: HistEntry['k'] = 'full',
  extra: Partial<HistEntry> = {},
): HistEntry {
  return {
    d: dkey(d),
    ts: d.getTime(),
    k,
    day: 'A',
    ex: [],
    fb: 'ok',
    dur: 600,
    ups: [],
    xp: 40,
    ...extra,
  }
}
