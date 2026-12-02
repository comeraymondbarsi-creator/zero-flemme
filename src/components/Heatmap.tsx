import { DAYS } from '../data/exercises'
import { addD, dkey, fdate, monday } from '../logic/dates'
import type { State } from '../logic/state'

/** Calendrier de régularité : 16 dernières semaines (V1 : heat). */
export function Heatmap({ s, now = new Date() }: { s: State; now?: Date }) {
  const tk = dkey(now)
  const start = addD(monday(now), -15 * 7)
  const map: Record<string, number> = {}
  for (const h of s.hist) {
    const r = h.k === 'full' ? 3 : h.k === 'mini' ? 2 : 1
    map[h.d] = Math.max(map[h.d] || 0, r)
  }
  const cells = []
  for (let r = 0; r < 7; r++) {
    cells.push(<em key={`l${r}`}>{DAYS[r]}</em>)
    for (let c = 0; c < 16; c++) {
      const k = dkey(addD(start, c * 7 + r))
      let cl = map[k] === 3 ? 'f' : map[k] === 2 ? 'm' : map[k] === 1 ? 'w' : ''
      if (!cl && k < tk && k >= s.created && s.profile?.days.includes(r)) cl = 'x'
      if (k < s.created || k > tk) cl += ' o'
      if (k === tk) cl += ' t'
      cells.push(<i key={k} className={cl.trim()} title={fdate(k)} />)
    }
  }
  return (
    <>
      <div
        className="heat"
        role="img"
        aria-label="Calendrier des séances des 16 dernières semaines"
      >
        {cells}
      </div>
      <div className="lg">
        <span>
          <i style={{ background: 'var(--or)' }} />
          Séance
        </span>
        <span>
          <i style={{ background: 'var(--or50)' }} />
          Mini
        </span>
        <span>
          <i style={{ background: 'var(--or22)' }} />2 minutes
        </span>
        <span>
          <i style={{ boxShadow: 'inset 0 0 0 2px var(--orA)' }} />
          Prévu, raté
        </span>
      </div>
    </>
  )
}
