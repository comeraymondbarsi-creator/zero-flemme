import { X } from '../data/exercises'
import { addD, dkey, monday } from './dates'
import type { HistEntry, State } from './state'

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

/** Répétitions d'une séance (exos en répétitions uniquement). */
export const repsOf = (h: HistEntry) =>
  sum(h.ex.map((e) => (X[e.id] && X[e.id].t === 'r' ? sum(e.v) : 0)))

/** Secondes tenues dans une séance (gainages). */
export const holdOf = (h: HistEntry) =>
  sum(h.ex.map((e) => (X[e.id] && X[e.id].t === 's' ? sum(e.v) : 0)))

export const totalReps = (s: State) => sum(s.hist.map(repsOf))
export const totalMinutes = (s: State) => Math.round(sum(s.hist.map((h) => h.dur || 0)) / 60)

/** Répétitions par semaine, des plus anciennes aux plus récentes. */
export function repsPerWeek(s: State, now = new Date(), n = 8): { start: Date; reps: number }[] {
  const mon = monday(now)
  const rows: { start: Date; reps: number }[] = []
  for (let i = n - 1; i >= 0; i--) {
    const ws = addD(mon, -7 * i)
    const a = dkey(ws)
    const b = dkey(addD(ws, 7))
    rows.push({ start: ws, reps: sum(s.hist.filter((h) => h.d >= a && h.d < b).map(repsOf)) })
  }
  return rows
}

export interface RecordRec {
  /** meilleure série */
  v: number
  d: string
}

/** Meilleure série de chaque exercice. */
export function records(hist: HistEntry[]): Record<string, RecordRec> {
  const out: Record<string, RecordRec> = {}
  for (const h of hist) {
    for (const e of h.ex) {
      if (!X[e.id]) continue
      const v = Math.max(0, ...e.v)
      if (v > 0 && (!out[e.id] || v > out[e.id].v)) out[e.id] = { v, d: h.d }
    }
  }
  return out
}

export interface NewRecord {
  id: string
  v: number
  prev: number
}

/** Records battus par une séance (l'exercice doit avoir déjà été fait avant). */
export function newRecords(before: HistEntry[], h: HistEntry): NewRecord[] {
  const rec = records(before)
  const out: NewRecord[] = []
  for (const e of h.ex) {
    const prev = rec[e.id]
    const v = Math.max(0, ...e.v)
    if (prev && v > prev.v && !out.some((r) => r.id === e.id))
      out.push({ id: e.id, v, prev: prev.v })
  }
  return out
}

/** Au moins un record battu dans tout l'historique ? */
export function anyRecordBroken(hist: HistEntry[]): boolean {
  for (let i = 1; i < hist.length; i++) {
    if (newRecords(hist.slice(0, i), hist[i]).length) return true
  }
  return false
}
