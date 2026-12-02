import { useEffect, useRef, useState } from 'react'
import type { TestValues } from '../logic/actions'
import { fshort } from '../logic/dates'
import type { TestEntry } from '../logic/state'

/** Courbe d'un chiffre du test du mois. */
export function TestChart({ tests, k }: { tests: TestEntry[]; k: keyof TestValues }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const last = tests[tests.length - 1]
  const T = tests.filter((t) => t[k] !== '' && (k !== 'pull' || t.pt === last?.pt))
  const H = 120
  let body = null
  if (w && !T.length) {
    body = (
      <text x={0} y={H / 2}>
        Aucun test pour l’instant
      </text>
    )
  } else if (w) {
    const vals = T.map((t) => Number(t[k]))
    const mx = Math.max(...vals, 1) * 1.15
    const l = 16
    const r = w < 360 ? 24 : 36
    const top = 20
    const b = 22
    const xs = (i: number) => (T.length === 1 ? w / 2 : l + ((w - l - r) * i) / (T.length - 1))
    const ys = (v: number) => top + (H - top - b) * (1 - v / mx)
    const li = vals.length - 1
    body = (
      <>
        <line x1={0} x2={w} y1={H - b} y2={H - b} stroke="var(--line)" strokeWidth={2} />
        {T.length > 1 && (
          <polyline
            points={vals.map((v, i) => `${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join(' ')}
            fill="none"
            stroke="var(--or)"
            strokeWidth={3}
            strokeLinejoin="round"
          />
        )}
        {vals.map((v, i) => (
          <circle key={i} cx={xs(i)} cy={ys(v)} r={5} fill="var(--or)" />
        ))}
        <text
          x={xs(li)}
          y={ys(vals[li]) - 10}
          textAnchor={T.length === 1 ? 'middle' : 'end'}
          style={{ fill: 'var(--ink)' }}
        >
          {vals[li]}
        </text>
        <text x={xs(0)} y={H - 4} textAnchor={T.length === 1 ? 'middle' : 'start'}>
          {fshort(T[0].d)}
        </text>
        {T.length > 1 && (
          <text x={xs(li)} y={H - 4} textAnchor="end">
            {fshort(T[li].d)}
          </text>
        )}
      </>
    )
  }
  return (
    <div className="fig" ref={ref}>
      <svg aria-hidden="true" width={w || undefined} height={H}>
        {body}
      </svg>
    </div>
  )
}
