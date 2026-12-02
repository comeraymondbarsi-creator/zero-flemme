import { describe, expect, it } from 'vitest'
import { buildIcs, fold, icsText } from './ics'
import { NOW } from './testUtils'

const P = {
  name: 'Sam',
  equip: [],
  days: [4, 0, 2],
  dur: 15,
  goal: 'muscle' as const,
  time: '17:30',
}

describe('rappel .ics', () => {
  const ics = buildIcs(P, 'https://exemple.github.io/zero-flemme/', NOW)
  const lines = ics.split('\r\n')

  it('format calendrier valide', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics).not.toMatch(/[^\r]\n/)
    expect(lines.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(1)
    expect(lines).toContain('BEGIN:VALARM')
  })

  it('répétition chaque semaine aux jours choisis', () => {
    expect(lines).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR')
  })

  it('commence au prochain jour prévu, à l’heure choisie, pour la durée choisie', () => {
    // NOW = mardi 1er déc. 2026 -> prochain jour prévu : mercredi 2
    expect(lines).toContain('DTSTART:20261202T173000')
    expect(lines).toContain('DTEND:20261202T174500')
  })

  it('ne dépasse pas minuit', () => {
    const late = buildIcs({ ...P, time: '23:55' }, '', NOW)
    expect(late).toContain('DTEND:20261202T235900')
  })

  it('échappe et plie les lignes longues', () => {
    expect(icsText('a,b;c\nd')).toBe('a\\,b\\;c\\nd')
    const long = 'DESCRIPTION:' + 'é'.repeat(100)
    const f = fold(long)
    for (const l of f.split('\r\n'))
      expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
    expect(f.replace(/\r\n /g, '')).toBe(long)
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
  })
})
