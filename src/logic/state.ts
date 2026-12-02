import {
  EQUIPS,
  GOALS,
  ORDER,
  X,
  type Cat,
  type Equip,
  type GoalId,
  type PullTest,
} from '../data/exercises'
import { dkey } from './dates'
import { defaults, fit, range } from './exercise'

export interface Profile {
  name: string
  equip: Equip[]
  /** 0 = lundi … 6 = dimanche */
  days: number[]
  /** durée visée en minutes */
  dur: number
  goal: GoalId
  /** « HH:MM » */
  time: string
}

export interface Prog {
  rung: string
  target: number
  fails: number
}
export type ProgMap = Record<Cat, Prog>

export interface ExLog {
  id: string
  c: Cat
  /** 1 = exo principal (compte pour la progression), 0 = volume */
  m: 0 | 1
  /** objectif du jour */
  t: number
  /** valeurs réalisées, une par série */
  v: number[]
  /** arrêté à cause d'une douleur : pas d'évaluation */
  pain?: 1
}

export type Kind = 'full' | 'mini' | 'warm'
export type Feedback = 'easy' | 'ok' | 'hard'

export interface HistEntry {
  d: string
  ts: number
  k: Kind
  day: 'A' | 'B'
  ex: ExLog[]
  fb: Feedback | null
  /** durée en secondes */
  dur: number
  ups: string[]
  xp: number
  /** progression avant la séance (seulement sur la dernière, pour « Annuler ») */
  before?: ProgMap
  j2?: 1
  downs?: string[]
}

export interface TestEntry {
  d: string
  push: number | ''
  knees: number | ''
  legs: number | ''
  core: number | ''
  pull: number | ''
  pt: PullTest
}

export interface BadgeRec {
  d: string
  ts: number
}

export interface QuestRec {
  id: string
  text: string
  /** exercice lié (pour ouvrir sa fiche) */
  ex?: string
  xp: number
  done?: number
}

export interface WeeklyRec {
  id: string
  goal: number
  cat?: Cat
}

export type Theme = 'auto' | 'light' | 'dark'

export interface State {
  v: number
  created: string
  profile: Profile | null
  prog: ProgMap
  best: Partial<Record<Cat, number>>
  hist: HistEntry[]
  tests: TestEntry[]
  badges: Record<string, BadgeRec>
  voice: boolean
  at: number
  // --- ajouts V2 (absents des sauvegardes V1, donc tous optionnels à l'import)
  metro: boolean
  sound: boolean
  theme: Theme
  notif: boolean
  quests: Record<string, QuestRec>
  weekly: Record<string, WeeklyRec>
  // --- ajouts V2.1 (version 3)
  /** enchaîner les exos chronométrés sans attendre « Go » (ancien comportement) */
  autoChain: boolean
  /** exos déjà découverts (écran « Découverte » vu) : id -> date */
  seen: Record<string, string>
}

/**
 * Versions : 1 = V1, 2 = V2, 3 = V2.1 (autoChain + seen).
 * Toute version plus ancienne est migrée par `normalize` : rien n'est perdu.
 */
export const STATE_VERSION = 3

export const blank = (now = new Date()): State => ({
  v: STATE_VERSION,
  created: dkey(now),
  profile: null,
  prog: {} as ProgMap,
  best: {},
  hist: [],
  tests: [],
  badges: {},
  voice: true,
  at: 0,
  metro: false,
  sound: true,
  theme: 'auto',
  notif: false,
  quests: {},
  weekly: {},
  autoChain: false,
  seen: {},
})

export const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T

// ---------- validation douce (pour l'import de la V1 et les vieilles données)

type Obj = Record<string, unknown>
const isObj = (o: unknown): o is Obj => !!o && typeof o === 'object' && !Array.isArray(o)
const isKey = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
const num = (v: unknown, def = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : def)
const isCat = (c: unknown): c is Cat => typeof c === 'string' && (ORDER as string[]).includes(c)
const testVal = (v: unknown): number | '' => {
  if (v === '' || v === null || v === undefined) return ''
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.max(0, Math.min(999, n)) : ''
}

function normProfile(p: unknown): Profile | null {
  if (!isObj(p)) return null
  const equip = Array.isArray(p.equip)
    ? (p.equip.filter((e) => (EQUIPS as unknown[]).includes(e)) as Equip[])
    : []
  const days = Array.isArray(p.days)
    ? [...new Set(p.days.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(
        (a, b) => a - b,
      )
    : []
  const goal = typeof p.goal === 'string' && p.goal in GOALS ? (p.goal as GoalId) : 'muscle'
  const time =
    typeof p.time === 'string' && /^\d{1,2}:\d{2}$/.test(p.time) ? p.time.padStart(5, '0') : '17:30'
  const name = typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 24) : 'champion'
  return {
    name,
    equip,
    days: days.length ? days : [0, 2, 4],
    dur: Math.max(5, Math.min(60, Math.round(num(p.dur, 15)))) || 15,
    goal,
    time,
  }
}

function normExLog(e: unknown): ExLog | null {
  if (!isObj(e) || typeof e.id !== 'string' || !isCat(e.c)) return null
  const v = Array.isArray(e.v) ? e.v.map((x) => Math.max(0, num(x))) : []
  const out: ExLog = { id: e.id, c: e.c, m: e.m ? 1 : 0, t: num(e.t), v }
  if (e.pain) out.pain = 1
  return out
}

function normProgMap(p: unknown): Partial<ProgMap> {
  const out: Partial<ProgMap> = {}
  if (!isObj(p)) return out
  for (const c of ORDER) {
    const r = p[c]
    if (isObj(r) && typeof r.rung === 'string' && X[r.rung] && X[r.rung].c === c) {
      out[c] = { rung: r.rung, target: Math.max(1, num(r.target, 1)), fails: num(r.fails) }
    }
  }
  return out
}

function normHist(h: unknown): HistEntry | null {
  if (!isObj(h) || !isKey(h.d)) return null
  const k: Kind = h.k === 'full' || h.k === 'mini' || h.k === 'warm' ? h.k : 'full'
  const out: HistEntry = {
    d: h.d,
    ts: num(h.ts, 0),
    k,
    day: h.day === 'B' ? 'B' : 'A',
    ex: Array.isArray(h.ex) ? (h.ex.map(normExLog).filter(Boolean) as ExLog[]) : [],
    fb: h.fb === 'easy' || h.fb === 'ok' || h.fb === 'hard' ? h.fb : null,
    dur: Math.max(0, num(h.dur)),
    ups: Array.isArray(h.ups) ? h.ups.filter((u): u is string => typeof u === 'string') : [],
    xp: Math.max(0, num(h.xp)),
  }
  if (h.j2) out.j2 = 1
  if (Array.isArray(h.downs)) out.downs = h.downs.filter((u): u is string => typeof u === 'string')
  if (isObj(h.before)) {
    const b = normProgMap(h.before)
    if (ORDER.every((c) => b[c])) out.before = b as ProgMap
  }
  return out
}

function normTest(t: unknown): TestEntry | null {
  if (!isObj(t) || !isKey(t.d)) return null
  const pt: PullTest =
    t.pt === 'barre' || t.pt === 'table' || t.pt === 'sac' || t.pt === 'none' ? t.pt : 'none'
  return {
    d: t.d,
    push: testVal(t.push),
    knees: testVal(t.knees),
    legs: testVal(t.legs),
    core: testVal(t.core),
    pull: testVal(t.pull),
    pt,
  }
}

/** Remet n'importe quel objet (V1, V2, à moitié cassé) en état valide. */
export function normalize(raw: unknown, now = new Date()): State {
  const st = blank(now)
  if (!isObj(raw)) return st
  if (isKey(raw.created)) st.created = raw.created
  st.profile = normProfile(raw.profile)
  st.hist = Array.isArray(raw.hist) ? (raw.hist.map(normHist).filter(Boolean) as HistEntry[]) : []
  st.hist.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.ts - b.ts))
  // seule la dernière séance garde « before » (comme la V1)
  st.hist.forEach((h, i) => {
    if (i < st.hist.length - 1) delete h.before
  })
  st.tests = Array.isArray(raw.tests)
    ? (raw.tests.map(normTest).filter(Boolean) as TestEntry[])
    : []
  if (isObj(raw.badges)) {
    for (const [k, b] of Object.entries(raw.badges)) {
      if (isObj(b) && isKey(b.d)) st.badges[k] = { d: b.d, ts: num(b.ts) }
    }
  }
  if (isObj(raw.best)) {
    for (const c of ORDER) {
      const v = raw.best[c]
      if (typeof v === 'number' && v >= 0) st.best[c] = v
    }
  }
  st.voice = raw.voice !== false
  st.at = num(raw.at)
  st.metro = raw.metro === true
  st.sound = raw.sound !== false
  st.theme = raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : 'auto'
  st.notif = raw.notif === true
  if (isObj(raw.quests)) {
    for (const [k, q] of Object.entries(raw.quests)) {
      if (isKey(k) && isObj(q) && typeof q.id === 'string' && typeof q.text === 'string') {
        const rec: QuestRec = { id: q.id, text: q.text, xp: num(q.xp, 15) }
        if (typeof q.ex === 'string' && X[q.ex]) rec.ex = q.ex
        if (typeof q.done === 'number') rec.done = q.done
        st.quests[k] = rec
      }
    }
  }
  if (isObj(raw.weekly)) {
    for (const [k, w] of Object.entries(raw.weekly)) {
      if (isKey(k) && isObj(w) && typeof w.id === 'string') {
        const rec: WeeklyRec = { id: w.id, goal: Math.max(1, num(w.goal, 1)) }
        if (isCat(w.cat)) rec.cat = w.cat
        st.weekly[k] = rec
      }
    }
  }
  // --- V2.1 (migration depuis la version 1 ou 2)
  st.autoChain = raw.autoChain === true
  if (isObj(raw.seen)) {
    for (const [id, d] of Object.entries(raw.seen)) {
      if (X[id] && isKey(d)) st.seen[id] = d
    }
  } else {
    // anciennes données : les exos déjà faits sont déjà connus, pas d'écran « Découverte »
    for (const h of st.hist)
      for (const e of h.ex) if (X[e.id] && !st.seen[e.id]) st.seen[e.id] = h.d
  }
  const prog = normProgMap(raw.prog)
  if (st.profile) {
    const p = st.profile
    const g = GOALS[p.goal]
    const d = defaults(p.equip)
    for (const c of ORDER) {
      const cur = prog[c]
      if (!cur) {
        const id = fit(c, d[c], p.equip)
        prog[c] = { rung: id, target: X[id].t === 's' ? g.s[0] : g.r[0], fails: 0 }
      }
    }
  }
  st.prog = prog as ProgMap
  // sécurité : objectif jamais sous le bas de la fourchette
  // (au-dessus, c'est normal au sommet d'une échelle : l'objectif continue de monter)
  if (st.profile) {
    for (const c of ORDER) {
      const pr = st.prog[c]
      pr.target = Math.max(range(pr.rung, st.profile.goal)[0], Math.round(pr.target))
    }
  }
  return st
}

export class ImportError extends Error {}

/**
 * Lit un texte collé ou un fichier : accepte le JSON de « Copier mes données » (V1)
 * et l'export de la V2.
 */
export function parseImport(text: string, now = new Date()): State {
  let t = text.trim()
  if (!t) throw new ImportError('Le texte est vide. Colle tes données ou choisis un fichier.')
  // tolère un texte entouré de guillemets ou de ```
  t = t
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```$/, '')
    .trim()
  let raw: unknown
  try {
    raw = JSON.parse(t)
    if (typeof raw === 'string') raw = JSON.parse(raw)
  } catch {
    throw new ImportError(
      'Ce texte n’est pas lisible. Vérifie que tu as bien tout copié, du premier { au dernier }.',
    )
  }
  if (isObj(raw) && isObj(raw.state) && raw.app === 'zero-flemme') raw = raw.state
  if (!isObj(raw) || (!('profile' in raw) && !('hist' in raw))) {
    throw new ImportError('Ce ne sont pas des données Zéro Flemme.')
  }
  const st = normalize(raw, now)
  if (!st.profile && !st.hist.length) {
    throw new ImportError('Ces données sont vides : aucun profil ni séance à importer.')
  }
  return st
}

export const exportData = (s: State) =>
  JSON.stringify({ app: 'zero-flemme', version: STATE_VERSION, exported: Date.now(), state: s })
