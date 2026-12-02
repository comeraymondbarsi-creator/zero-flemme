import { DAYS, MON } from '../data/exercises'

/** Dates « clés » au format AAAA-MM-JJ, en heure locale (comme la V1). */
export const pad = (n: number) => String(n).padStart(2, '0')

export const dkey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const parse = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addD = (d: Date, n: number) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() + n)
  return x
}

/** Jour de la semaine : 0 = lundi … 6 = dimanche. */
export const dow = (d: Date) => (d.getDay() + 6) % 7

export const monday = (d: Date) => addD(d, -dow(d))

export const weekKey = (d: Date) => dkey(monday(d))

/** « lun. 3 févr. » */
export const fdate = (k: string) => {
  const d = parse(k)
  return `${DAYS[dow(d)].toLowerCase()}. ${d.getDate()} ${MON[d.getMonth()]}`
}

/** « 3 févr. » */
export const fshort = (k: string) => {
  const d = parse(k)
  return `${d.getDate()} ${MON[d.getMonth()]}`
}

/** Nombre de jours entre deux clés (b - a). */
export const daysBetween = (a: string, b: string) =>
  Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5)

/** Petit hachage stable (pour choisir la quête du jour, etc.). */
export const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
