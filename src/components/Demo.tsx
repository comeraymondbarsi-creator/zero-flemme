import { useEffect, useRef, useState } from 'react'
import { ANIMS, errorPoses } from '../anim/poses'
import { demoTimes } from '../anim/rig'
import { GUIDE, MUSCLE_NAMES, videoUrl, X } from '../data/exercises'
import { Figure, type CuePhase } from './Figure'
import { useReducedMotion } from './hooks'

const STEPS: [string, CuePhase][] = [
  ['Départ', 'start'],
  ['Milieu', 'mid'],
  ['Retour', 'back'],
]

/**
 * Démo d'un mouvement : animation (au ralenti la première fois, puis à vitesse normale),
 * boutons Lecture/Pause et Ralenti, et 3 images fixes « Départ / Milieu / Retour » avec repères.
 */
export function Demo({ id, compact }: { id: string; compact?: boolean }) {
  const reduced = useReducedMotion()
  const spec = ANIMS[id]
  const times = spec ? demoTimes(spec) : [0, 0.5, 0.75]
  const [playing, setPlaying] = useState(!reduced)
  const [slow, setSlow] = useState(true)
  const [sel, setSel] = useState<number | null>(reduced ? 0 : null)
  const touched = useRef(false)
  // au ralenti pendant un tour, puis vitesse normale (sauf si on a choisi soi-même)
  useEffect(() => {
    if (!spec || reduced) return
    const t = window.setTimeout(
      () => {
        if (!touched.current) setSlow(false)
      },
      spec.dur * 2 * 1000,
    )
    return () => window.clearTimeout(t)
  }, [spec, reduced])
  if (!spec) return null
  const name = X[id]?.n ?? id
  return (
    <div className={`mdemo${compact ? ' compact' : ''}`}>
      <div className="mdemo-main">
        {sel === null ? (
          <Figure
            id={id}
            play
            speed={slow ? 2 : 1}
            paused={!playing}
            className="mdemo-fig"
            label={`Animation : ${name}`}
          />
        ) : (
          <Figure
            id={id}
            at={times[sel]}
            cues={STEPS[sel][1]}
            className="mdemo-fig"
            label={`${name} : ${STEPS[sel][0]}`}
          />
        )}
        {slow && sel === null && playing && <span className="mdemo-tag">Ralenti</span>}
      </div>
      <div className="mdemo-ctrl">
        <button
          className="btn sm"
          onClick={() => {
            touched.current = true
            if (sel !== null) {
              setSel(null)
              setPlaying(true)
            } else setPlaying((p) => !p)
          }}
        >
          {playing && sel === null ? '❚❚ Pause' : '▶ Lecture'}
        </button>
        <button
          className="btn sm"
          aria-pressed={slow}
          onClick={() => {
            touched.current = true
            setSlow((s) => !s)
            if (sel !== null) {
              setSel(null)
              setPlaying(true)
            }
          }}
        >
          🐢 Ralenti
        </button>
      </div>
      <div className="mdemo-steps" role="group" aria-label="Le mouvement en 3 temps">
        {STEPS.map(([lab, phase], i) => (
          <button
            key={lab}
            className="mdemo-step"
            aria-pressed={sel === i}
            onClick={() => {
              touched.current = true
              setSel(i)
              setPlaying(false)
            }}
          >
            <Figure id={id} at={times[i]} cues={phase} label={`${name} : ${lab}`} />
            <span>
              {i + 1}. {lab}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

/** Les 3 puces « Place-toi / Fais / Attention » + muscles travaillés. */
export function GuideBullets({ id }: { id: string }) {
  const g = GUIDE[id]
  if (!g) return null
  return (
    <>
      <ul className="bullets">
        <li>
          <b>Place-toi</b>
          {g.setup}
        </li>
        <li>
          <b>Fais</b>
          {g.move}
        </li>
        <li>
          <b>Attention</b>
          {g.watch}
        </li>
      </ul>
      <p className="muscles">
        <i aria-hidden="true" /> Ça travaille : {g.muscles.map((m) => MUSCLE_NAMES[m]).join(', ')}
      </p>
    </>
  )
}

/** Erreurs fréquentes : image ✗ à côté de l'image ✓. */
export function CommonErrors({ id }: { id: string }) {
  const g = GUIDE[id]
  if (!g) return null
  return (
    <div className="errors">
      {g.errors.map((e) => {
        const p = errorPoses(id, e.id)
        if (!p) return null
        return (
          <div key={e.id} className="err-pair">
            <figure className="bad">
              <Figure id={id} pose={p.bad} label={`Mauvaise posture : ${e.bad}`} />
              <figcaption>
                <span className="mark" aria-hidden="true">
                  ✗
                </span>{' '}
                {e.bad}
              </figcaption>
            </figure>
            <figure className="good">
              <Figure id={id} pose={p.good} label={`Bonne posture : ${e.fix}`} />
              <figcaption>
                <span className="mark" aria-hidden="true">
                  ✓
                </span>{' '}
                {e.fix}
              </figcaption>
            </figure>
          </div>
        )
      })}
    </div>
  )
}

export function VideoLink({ id }: { id: string }) {
  const name = X[id]?.n
  if (!name) return null
  return (
    <a className="btn sm video" href={videoUrl(name)} target="_blank" rel="noopener noreferrer">
      ▶ Voir une vidéo
    </a>
  )
}
