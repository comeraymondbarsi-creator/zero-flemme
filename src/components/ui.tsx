import type { ReactNode } from 'react'
import { badgeById } from '../logic/badges'
import { BADGES } from '../logic/badges'
import { fdate } from '../logic/dates'
import type { State } from '../logic/state'
import type { LevelInfo } from '../logic/xp'

interface ChipsProps<T extends string | number> {
  options: [T, string][]
  value: T | T[]
  onChange: (v: T) => void
  label: string
  className?: string
}

/** Boutons à choisir (un seul ou plusieurs). */
export function Chips<T extends string | number>({
  options,
  value,
  onChange,
  label,
  className,
}: ChipsProps<T>) {
  const on = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v)
  return (
    <div className={`chips${className ? ` ${className}` : ''}`} role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button
          type="button"
          key={String(v)}
          className="chip"
          aria-pressed={on(v)}
          onClick={() => onChange(v)}
        >
          {l}
        </button>
      ))}
    </div>
  )
}

export function Toggle({
  label,
  help,
  checked,
  onChange,
}: {
  label: string
  help?: ReactNode
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="toggle">
      <div>
        <b>{label}</b>
        {help && <small>{help}</small>}
      </div>
      <button
        type="button"
        className="switch"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
      />
    </div>
  )
}

/** Anneau de niveau (bleu électrique, comme la V1). */
export function LevelRing({ L, size = 104 }: { L: LevelInfo; size?: number }) {
  const r = 44
  const c = 2 * Math.PI * r
  const off = c * (1 - L.cur / L.span)
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 104 104" aria-hidden="true">
        <circle cx="52" cy="52" r={r} fill="none" stroke="var(--line)" strokeWidth="10" />
        <circle
          cx="52"
          cy="52"
          r={r}
          fill="none"
          stroke="var(--bl)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c.toFixed(1)}
          strokeDashoffset={off.toFixed(1)}
        />
      </svg>
      <span>{L.L}</span>
    </div>
  )
}

/** Hexagone de badge. */
export function BadgeIcon({ id, on, size = 44 }: { id: string; on: boolean; size?: number }) {
  const b = badgeById(id)
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} aria-hidden="true">
      <polygon points="22,2 40,12 40,32 22,42 4,32 4,12" fill={on ? 'var(--or)' : 'var(--line)'} />
      <polygon
        points="22,9 34,16 34,28 22,35 10,28 10,16"
        fill="none"
        stroke={on ? 'var(--oi)' : 'var(--mut)'}
        strokeWidth="2"
      />
      <text
        x="22"
        y="27"
        textAnchor="middle"
        fontFamily="Barlow Condensed,sans-serif"
        fontWeight="800"
        fontSize="13"
        fill={on ? 'var(--oi)' : 'var(--mut)'}
      >
        {b?.g ?? ''}
      </text>
    </svg>
  )
}

export function BadgeGrid({ s }: { s: State }) {
  return (
    <div className="bdg">
      {BADGES.map((b) => {
        const got = s.badges[b.id]
        return (
          <div className={`bd${got ? '' : ' off'}`} key={b.id}>
            <BadgeIcon id={b.id} on={!!got} />
            <div>
              <b>{b.n}</b>
              <small>{got ? `Obtenu le ${fdate(got.d)}` : b.d}</small>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Anneau de minuteur pour la séance. */
export function TimerRing({ rem, dur, label }: { rem: number; dur: number; label?: string }) {
  const c = 552.9
  const off = c * (1 - rem / Math.max(0.001, dur))
  return (
    <div className="tring">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle
          cx="100"
          cy="100"
          r="88"
          fill="none"
          stroke="currentColor"
          strokeOpacity=".18"
          strokeWidth="14"
        />
        <circle
          className="rg"
          cx="100"
          cy="100"
          r="88"
          fill="none"
          stroke="currentColor"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off.toFixed(1)}
        />
      </svg>
      <div className="bigN" role="timer" aria-label={label ?? 'secondes restantes'}>
        {Math.ceil(rem)}
      </div>
    </div>
  )
}
