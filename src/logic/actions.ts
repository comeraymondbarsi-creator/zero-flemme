// Toutes les transformations de l'état, en fonctions pures : (état, entrée, date) -> nouvel état.

import { GOALS, LAD, ORDER, PT, X, type Cat } from '../data/exercises'
import { checkBadges, updBest } from './badges'
import { dkey, weekKey } from './dates'
import { defaults, fit, place, pullType, range } from './exercise'
import { evaluate } from './progression'
import { weeklyStatus } from './quests'
import {
  blank,
  clone,
  type ExLog,
  type Feedback,
  type HistEntry,
  type Kind,
  type Profile,
  type State,
  type TestEntry,
} from './state'
import { newRecords, type NewRecord } from './stats'
import { weeks } from './weeks'
import { lvl, sessionXP, totalXP, type LevelInfo } from './xp'

export interface Rewards {
  xp: number
  before: LevelInfo
  after: LevelInfo
  /** nouveau niveau atteint */
  levelUp: boolean
  badges: string[]
}

function rewards(prev: State, next: State, badges: string[]): Rewards {
  const x0 = totalXP(prev)
  const x1 = totalXP(next)
  const before = lvl(x0)
  const after = lvl(x1)
  return { xp: x1 - x0, before, after, levelUp: after.L > before.L, badges }
}

// ---------- onboarding

export interface OnboardingForm {
  name: string
  equip: Profile['equip']
  days: number[]
  dur: number
  goal: Profile['goal']
  time: string
}

export type TestValues = Omit<TestEntry, 'd' | 'pt'>

export function finishOnboarding(
  s: State,
  f: OnboardingForm,
  test: TestValues | null,
  now = new Date(),
): State {
  const eq = [...f.equip]
  const profile: Profile = {
    name: f.name.trim().slice(0, 24) || 'champion',
    equip: eq,
    days: [...f.days].sort((a, b) => a - b),
    dur: f.dur,
    goal: f.goal,
    time: f.time || '17:30',
  }
  const st: State = { ...clone(s), profile, created: dkey(now) }
  const r = test ? place(test, eq) : defaults(eq)
  st.prog = {} as State['prog']
  for (const c of ORDER) {
    const id = fit(c, r[c], eq)
    st.prog[c] = { rung: id, target: range(id, profile.goal)[0], fails: 0 }
  }
  st.tests = test ? [{ ...test, d: dkey(now), pt: pullType(eq) }] : []
  st.best = updBest(st)
  st.badges = checkBadges(st, now).badges
  return st
}

// ---------- fin de séance

export interface SessionInput {
  final: Kind
  logs: ExLog[]
  sets: number
  j2: boolean
  day: 'A' | 'B'
  /** début de la séance (ms) */
  t0: number
}

export interface TargetNote {
  c: Cat
  id: string
  from: number
  to: number
}

export interface SessionResult extends Rewards {
  final: Kind
  ups: string[]
  downs: string[]
  notes: TargetNote[]
  records: NewRecord[]
  week: { pts: number; goal: number }
  /** défi de la semaine réussi grâce à cette séance */
  weeklyMet: boolean
}

export function completeSession(
  s: State,
  input: SessionInput,
  fb: Feedback | null,
  now = new Date(),
): { state: State; result: SessionResult } {
  const P = s.profile!
  const before = clone(s.prog)
  let prog = s.prog
  let ups: string[] = []
  let downs: string[] = []
  if (input.final === 'full') ({ prog, ups, downs } = evaluate(s.prog, input.logs, fb, P))
  const h: HistEntry = {
    d: dkey(now),
    ts: now.getTime(),
    k: input.final,
    day: input.day,
    ex: input.logs.map((e) => ({ ...e, v: [...e.v] })),
    fb,
    dur: Math.max(0, Math.round((now.getTime() - input.t0) / 1000)),
    ups,
    xp: sessionXP(input.final, input.sets, ups.length),
    before,
  }
  if (downs.length) h.downs = downs
  if (input.j2) h.j2 = 1
  const hist = s.hist.map((x) => {
    const { before: _b, ...rest } = x
    void _b
    return rest as HistEntry
  })
  hist.push(h)
  const wk = weekKey(now)
  const metBefore = !!weeklyStatus(s, wk)?.met
  const st: State = { ...s, prog, hist }
  st.best = updBest(st)
  const { badges, newIds } = checkBadges(st, now, h.ts)
  st.badges = badges
  const notes: TargetNote[] =
    input.final === 'full'
      ? ORDER.filter(
          (c) => before[c].rung === prog[c].rung && before[c].target !== prog[c].target,
        ).map((c) => ({ c, id: prog[c].rung, from: before[c].target, to: prog[c].target }))
      : []
  const w = weeks(st, now)
  return {
    state: st,
    result: {
      ...rewards(s, st, newIds),
      final: input.final,
      ups,
      downs,
      notes,
      records: newRecords(s.hist, h),
      week: { pts: w.pts, goal: w.goal },
      weeklyMet: !metBefore && !!weeklyStatus(st, wk)?.met,
    },
  }
}

/** Peut-on annuler la dernière séance ? */
export const canUndo = (s: State) => !!s.hist.length && !!s.hist[s.hist.length - 1].before

/** Annule la dernière séance (V1 : undo-ok). */
export function undoLast(s: State): State {
  const h = s.hist[s.hist.length - 1]
  if (!h || !h.before) return s
  const st: State = { ...s, prog: clone(h.before), hist: s.hist.slice(0, -1), best: {} }
  st.badges = Object.fromEntries(Object.entries(s.badges).filter(([, b]) => b.ts !== h.ts))
  st.best = updBest(st)
  return st
}

// ---------- test du mois

export const METRICS: [keyof TestValues, string, string][] = [
  ['push', 'Pompes', ''],
  ['legs', 'Squats', ''],
  ['core', 'Planche', ' s'],
  ['pull', 'Tirage', ''],
]

export const metricLabel = (k: keyof TestValues, t?: TestEntry) =>
  k === 'pull' && t
    ? PT[t.pt][0].replace(/ \((max|secondes)\)/, '')
    : METRICS.find((m) => m[0] === k)![1]

export const metricUnit = (k: keyof TestValues, t?: TestEntry) =>
  k === 'pull' && t ? (t.pt === 'none' ? ' s' : '') : METRICS.find((m) => m[0] === k)![2]

export interface TestCompare {
  k: keyof TestValues
  label: string
  prev: number
  cur: number
}

export interface TestResult extends Rewards {
  /** niveaux sautés grâce au test */
  ups: string[]
  cmp: TestCompare[]
}

export function saveTest(
  s: State,
  values: TestValues,
  now = new Date(),
): { state: State; result: TestResult } {
  const P = s.profile!
  const eq = P.equip
  const t: TestEntry = { ...values, d: dkey(now), pt: pullType(eq) }
  const prev = [...s.tests].reverse().find((x) => x.pt === t.pt) || s.tests[s.tests.length - 1]
  const sug = place(t, eq)
  const prog = clone(s.prog)
  const ups: string[] = []
  for (const c of ORDER) {
    if ((c === 'push' && t.push === '' && t.knees === '') || (c !== 'push' && t[c] === '')) continue
    const id = fit(c, sug[c], eq)
    if (LAD[c].indexOf(id) > LAD[c].indexOf(prog[c].rung)) {
      prog[c] = { rung: id, target: range(id, P.goal)[0], fails: 0 }
      ups.push(id)
    }
  }
  const st: State = { ...s, prog, tests: [...s.tests, t] }
  st.best = updBest(st)
  const { badges, newIds } = checkBadges(st, now)
  st.badges = badges
  const cmp: TestCompare[] = []
  if (prev) {
    for (const [k] of METRICS) {
      const a = prev[k]
      const b = t[k]
      if (a === '' || b === '' || (k === 'pull' && prev.pt !== t.pt)) continue
      cmp.push({ k, label: metricLabel(k, t), prev: a, cur: b })
    }
  }
  return { state: st, result: { ...rewards(s, st, newIds), ups, cmp } }
}

// ---------- profil

export function updateProfile(s: State, p: Profile): State {
  const g0 = s.profile?.goal
  const prog = clone(s.prog)
  for (const c of ORDER) {
    const pr = prog[c]
    const r = fit(c, pr.rung, p.equip)
    if (r !== pr.rung) {
      pr.rung = r
      pr.target = range(r, p.goal)[0]
      pr.fails = 0
    }
    if (g0 !== p.goal) {
      const [mn, mx] = range(pr.rung, p.goal)
      pr.target = Math.min(mx, Math.max(mn, pr.target))
    }
  }
  const st: State = { ...s, profile: { ...p, days: [...p.days].sort((a, b) => a - b) }, prog }
  st.best = updBest(st)
  return st
}

// ---------- quête du jour

export function completeQuest(s: State, now = new Date()): { state: State; result: Rewards } {
  const k = dkey(now)
  const q = s.quests[k]
  if (!q || q.done) return { state: s, result: rewards(s, s, []) }
  const st: State = { ...s, quests: { ...s.quests, [k]: { ...q, done: now.getTime() } } }
  const { badges, newIds } = checkBadges(st, now)
  st.badges = badges
  return { state: st, result: rewards(s, st, newIds) }
}

/** Tout effacer (garde les réglages de son et de thème). */
export function resetAll(s: State, now = new Date()): State {
  return {
    ...blank(now),
    voice: s.voice,
    metro: s.metro,
    sound: s.sound,
    theme: s.theme,
    autoChain: s.autoChain,
  }
}

/** L'exo a été découvert (écran « Découverte » validé). */
export function markSeen(s: State, ids: string[], now = new Date()): State {
  const add = ids.filter((id) => !s.seen[id])
  if (!add.length) return s
  const seen = { ...s.seen }
  for (const id of add) seen[id] = dkey(now)
  return { ...s, seen }
}

/** Faut-il montrer l'écran « Découverte » pour cet exo ? */
export const isNew = (s: State, id: string) => !!X[id] && !s.seen[id]

export const goalOf = (s: State) => GOALS[s.profile?.goal ?? 'muscle']
export const exName = (id: string) => X[id]?.n ?? id
