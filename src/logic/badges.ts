import { LAD, ORDER, type Cat } from '../data/exercises'
import { dkey } from './dates'
import { questsDone, weeklyWins } from './quests'
import { anyRecordBroken } from './stats'
import type { State } from './state'
import { nS, weeks, type WeeksInfo } from './weeks'

export interface Badge {
  id: string
  n: string
  d: string
  /** texte court dans l'hexagone */
  g: string
  ok: (s: State, w: WeeksInfo) => boolean
}

const reached = (s: State, c: Cat, id: string) => (s.best[c] ?? -1) >= LAD[c].indexOf(id)

function testImproved(s: State) {
  const T = s.tests
  if (T.length < 2) return false
  const a = T[0]
  const b = T[T.length - 1]
  return (
    (['push', 'legs', 'core'] as const).some((k) => a[k] !== '' && b[k] !== '' && +b[k] > +a[k]) ||
    (a.pt === b.pt && a.pull !== '' && b.pull !== '' && +b.pull > +a.pull)
  )
}

export const BADGES: Badge[] = [
  { id: 'first', g: '1', n: 'Premier pas', d: 'Ta toute première séance.', ok: (s) => nS(s) >= 1 },
  {
    id: 'lazy',
    g: '2’',
    n: 'Flemme battue',
    d: 'Lancer « Juste 2 minutes » ou le mode flemme.',
    ok: (s) => s.hist.some((h) => h.j2 || h.k === 'mini'),
  },
  {
    id: 'wk1',
    g: '7',
    n: 'Semaine parfaite',
    d: 'Objectif de la semaine atteint.',
    ok: (_, w) => w.best >= 1,
  },
  {
    id: 'up',
    g: '+1',
    n: 'Niveau supérieur',
    d: 'Ton premier exercice débloqué.',
    ok: (s) => s.hist.some((h) => h.ups && h.ups.length),
  },
  { id: 's10', g: '10', n: 'Lancé', d: '10 séances.', ok: (s) => nS(s) >= 10 },
  { id: 'wk4', g: '4S', n: 'Un mois carré', d: '4 semaines d’affilée.', ok: (_, w) => w.best >= 4 },
  {
    id: 'test',
    g: '↑',
    n: 'Plus fort qu’avant',
    d: 'Battre un chiffre au test du mois.',
    ok: (s) => testImproved(s),
  },
  {
    id: 'p4',
    g: 'P',
    n: 'Vraies pompes',
    d: 'Atteindre les pompes classiques.',
    ok: (s) => reached(s, 'push', 'p4'),
  },
  { id: 's30', g: '30', n: 'Habitude', d: '30 séances.', ok: (s) => nS(s) >= 30 },
  {
    id: 'wk12',
    g: '12',
    n: 'Trimestre de fer',
    d: '12 semaines d’affilée.',
    ok: (_, w) => w.best >= 12,
  },
  {
    id: 'l8',
    g: 'T',
    n: 'Première traction',
    d: 'Atteindre les tractions.',
    ok: (s) => reached(s, 'pull', 'l8'),
  },
  {
    id: 'g8',
    g: 'PS',
    n: 'Pistol squat',
    d: 'Atteindre le pistol squat.',
    ok: (s) => reached(s, 'legs', 'g8'),
  },
  {
    id: 'c6',
    g: 'H',
    n: 'Banane d’acier',
    d: 'Atteindre le hollow body.',
    ok: (s) => reached(s, 'core', 'c6'),
  },
  { id: 's75', g: '75', n: 'Inarrêtable', d: '75 séances.', ok: (s) => nS(s) >= 75 },
  // --- nouveaux en V2
  {
    id: 'rec',
    g: 'R',
    n: 'Record perso',
    d: 'Battre ta meilleure série sur un exercice.',
    ok: (s) => anyRecordBroken(s.hist),
  },
  {
    id: 'q5',
    g: 'Q',
    n: 'Quêteur',
    d: '5 quêtes du jour réussies.',
    ok: (s) => questsDone(s) >= 5,
  },
  {
    id: 'wc1',
    g: 'D',
    n: 'Défi relevé',
    d: 'Réussir un défi de la semaine.',
    ok: (s) => weeklyWins(s) >= 1,
  },
]

export const badgeById = (id: string) => BADGES.find((b) => b.id === id)

/** Meilleur niveau atteint par catégorie (V1 : updBest). */
export function updBest(s: State): State['best'] {
  const best = { ...s.best }
  for (const c of ORDER) {
    const pr = s.prog[c]
    if (!pr) continue
    const i = LAD[c].indexOf(pr.rung)
    if (!((best[c] ?? -1) >= i)) best[c] = i
  }
  return best
}

/** Débloque les nouveaux badges. Renvoie les badges mis à jour et la liste des nouveaux. */
export function checkBadges(s: State, now = new Date(), ts = now.getTime()) {
  const badges = { ...s.badges }
  const newIds: string[] = []
  if (!s.profile) return { badges, newIds }
  const w = weeks(s, now)
  for (const b of BADGES) {
    if (!badges[b.id] && b.ok(s, w)) {
      badges[b.id] = { d: dkey(now), ts }
      newIds.push(b.id)
    }
  }
  return { badges, newIds }
}
