import { dkey, dow } from './dates'
import type { Profile } from './state'

const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')

/** Échappe le texte selon la norme iCalendar (RFC 5545). */
export const icsText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** Coupe les lignes à 75 octets (RFC 5545 §3.1). */
export function fold(line: string): string {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const out: string[] = []
  let cur = ''
  let len = 0
  for (const ch of line) {
    const l = enc.encode(ch).length
    const max = out.length ? 74 : 75
    if (len + l > max) {
      out.push(cur)
      cur = ''
      len = 0
    }
    cur += ch
    len += l
  }
  out.push(cur)
  return out.join('\r\n ')
}

/**
 * Fichier .ics avec un rappel qui se répète chaque semaine aux jours et à l'heure choisis.
 * Heure « flottante » (sans fuseau) : le calendrier du téléphone la lit dans son heure locale.
 */
export function buildIcs(p: Profile, appUrl: string, now = new Date()): string {
  const [hh, mm] = p.time.split(':').map(Number)
  // premier jour prévu à partir d'aujourd'hui
  let first = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    if (p.days.includes(dow(d))) {
      first = d
      break
    }
  }
  const day = dkey(first).replace(/-/g, '')
  const t = (h: number, m: number) => `${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`
  const endMin = Math.min(24 * 60 - 1, hh * 60 + mm + Math.max(5, p.dur))
  const endH = Math.floor(endMin / 60)
  const endM = endMin % 60
  const days = [...p.days]
    .sort((a, b) => a - b)
    .map((d) => BYDAY[d])
    .join(',')
  const desc =
    'Ouvre Zéro Flemme et lance « Juste 2 minutes ». Rien d’autre à décider. ' +
    'Tu as le droit d’arrêter après. En général, on continue.' +
    (appUrl ? `\n${appUrl}` : '')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Zero Flemme//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:zero-flemme-${day}-${p.days.join('')}-${hh}${mm}@zero-flemme`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${day}T${t(hh, mm)}`,
    `DTEND:${day}T${t(endH, endM)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${days}`,
    `SUMMARY:${icsText('Zéro Flemme · Juste 2 minutes')}`,
    `DESCRIPTION:${icsText(desc)}`,
    ...(appUrl ? [`URL:${appUrl}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText('C’est l’heure : juste 2 minutes !')}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n') + '\r\n'
}
