import { useEffect, useRef, useState } from 'react'
import { PT, type Equip } from '../data/exercises'
import type { TestValues } from '../logic/actions'
import type { TestDraft } from './testDraft'
import { pullType } from '../logic/exercise'

/** Petit chrono pour mesurer un gainage tenu. */
function Stopwatch({ onStop }: { onStop: (sec: number) => void }) {
  const [t0, setT0] = useState<number | null>(null)
  const [now, setNow] = useState(0)
  const timer = useRef<number | null>(null)
  useEffect(() => () => void (timer.current && window.clearInterval(timer.current)), [])
  const sec = t0 ? Math.floor((now - t0) / 1000) : 0
  return (
    <div className="row sw">
      {t0 ? (
        <button
          type="button"
          className="btn sm ink"
          onClick={() => {
            if (timer.current) window.clearInterval(timer.current)
            setT0(null)
            onStop(sec)
          }}
        >
          Stop · {sec} s
        </button>
      ) : (
        <button
          type="button"
          className="btn sm"
          onClick={() => {
            const s = Date.now()
            setT0(s)
            setNow(s)
            timer.current = window.setInterval(() => setNow(Date.now()), 250)
          }}
        >
          Lancer le chrono
        </button>
      )}
      {t0 ? <span className="mut">Tiens bon… touche Stop quand tu lâches.</span> : null}
    </div>
  )
}

interface Props {
  equip: Equip[]
  value: TestDraft
  onChange: (d: TestDraft) => void
}

/** Test de départ / test du mois. */
export function TestForm({ equip, value, onChange }: Props) {
  const pt = pullType(equip)
  const set = (k: keyof TestValues, v: string) => onChange({ ...value, [k]: v })
  const row = (k: keyof TestValues, label: string, help: string, ph: string, timer = false) => (
    <div className="tst" key={k}>
      <div>
        <label htmlFor={`t-${k}`} className="lbl">
          {label}
        </label>
        <small>{help}</small>
      </div>
      <input
        id={`t-${k}`}
        type="number"
        inputMode="numeric"
        min={0}
        max={999}
        placeholder={ph}
        value={value[k]}
        onChange={(e) => set(k, e.target.value)}
      />
      {timer && <Stopwatch onStop={(s) => set(k, String(s))} />}
    </div>
  )
  return (
    <div>
      <p className="mut">
        Fais chaque test une seule fois, à fond mais proprement, avec 2 minutes de pause entre
        chaque. Note seulement les répétitions bien faites.
      </p>
      {row(
        'push',
        'Pompes classiques (max)',
        'Corps bien droit, poitrine près du sol. 0 si tu n’en fais aucune.',
        'ex : 8',
      )}
      {row(
        'knees',
        'Si 0 : pompes sur les genoux (max)',
        'Laisse vide si tu as fait des pompes classiques.',
        'ex : 10',
      )}
      {row(
        'legs',
        'Squats (max, arrête à 50)',
        'Cuisses parallèles au sol à chaque fois.',
        'ex : 25',
      )}
      {row(
        'core',
        'Planche (secondes)',
        'Sur les avant-bras, corps droit. Stop quand le dos se creuse.',
        'ex : 40',
        true,
      )}
      {row('pull', PT[pt][0], PT[pt][1], PT[pt][2], pt === 'none')}
    </div>
  )
}
