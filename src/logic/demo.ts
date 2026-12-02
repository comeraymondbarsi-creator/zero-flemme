import type { Cat } from '../data/exercises'
import { checkBadges, updBest } from './badges'
import { addD, dkey, dow, monday } from './dates'
import { ensureDaily } from './quests'
import { blank, type ExLog, type State } from './state'

/** Données d'exemple pour « Voir une démo » (V1 : makeDemo). */
export function makeDemo(now = new Date()): State {
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const st = blank(now)
  const start = addD(monday(now), -35)
  st.created = dkey(start)
  st.profile = {
    name: 'Sam',
    equip: ['chaise', 'sac'],
    days: [0, 2, 4],
    dur: 15,
    goal: 'muscle',
    time: '17:30',
  }
  st.prog = {
    push: { rung: 'p4', target: 12, fails: 0 },
    legs: { rung: 'g4', target: 10, fails: 0 },
    pull: { rung: 'l3', target: 14, fails: 0 },
    core: { rung: 'c3', target: 10, fails: 0 },
  }
  st.tests = [
    { d: dkey(start), push: 7, knees: '', legs: 22, core: 40, pull: 10, pt: 'sac' },
    { d: dkey(addD(start, 29)), push: 12, knees: '', legs: 34, core: 62, pull: 16, pt: 'sac' },
  ]
  const end = dkey(now)
  let n = 0
  for (let d = new Date(start); dkey(d) < end; d = addD(d, 1)) {
    const k = dkey(d)
    const pl = st.profile.days.includes(dow(d))
    const wkI = Math.floor((d.getTime() - start.getTime()) / (7 * 864e5))
    const skip = wkI === 3 && dow(d) === 2
    if (pl && !skip) {
      n++
      const early = n < 6
      const rows: [string, Cat, number][] = [
        ['p' + (early ? 3 : 4), 'push', early ? 10 : 9 + Math.floor(n / 5)],
        ['g' + (early ? 3 : 4), 'legs', 8 + (n % 4)],
        ['l3', 'pull', 8 + Math.floor(n / 2)],
        ['c' + (early ? 2 : 3), 'core', early ? 25 : 8 + (n % 3)],
      ]
      const ex: ExLog[] = rows.map(([id, c, t]) => ({
        id,
        c,
        m: 1,
        t,
        v: [t, t, t - (rnd() < 0.4 ? 1 : 0)],
      }))
      const ups = n === 6 ? ['p4', 'g4', 'c3'] : []
      st.hist.push({
        d: k,
        ts: d.getTime() + 17.5 * 3600e3,
        k: 'full',
        day: n % 2 ? 'A' : 'B',
        ex,
        fb: 'ok',
        dur: 840 + Math.round(rnd() * 120),
        ups,
        xp: 40 + 40 + 50 * ups.length,
      })
    } else if (wkI === 3 && dow(d) === 5) {
      st.hist.push({
        d: k,
        ts: d.getTime() + 17.5 * 3600e3,
        k: 'mini',
        day: 'A',
        ex: [],
        fb: null,
        dur: 300,
        ups: [],
        xp: 40,
        j2: 1,
      })
    }
  }
  st.best = updBest(st)
  // les exos déjà faits sont connus (pas d’écran « Découverte »)
  for (const h of st.hist) for (const e of h.ex) st.seen[e.id] ??= h.d
  st.badges = checkBadges(st, now).badges
  return ensureDaily(st, now)
}
