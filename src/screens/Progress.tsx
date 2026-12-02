import { useState } from 'react'
import { MON, X } from '../data/exercises'
import { canUndo, METRICS, metricLabel, metricUnit, undoLast } from '../logic/actions'
import { fdate } from '../logic/dates'
import { records, repsPerWeek, totalMinutes, totalReps } from '../logic/stats'
import { nextTestDate, nS, retestDue, weeks } from '../logic/weeks'
import { Modal } from '../components/Modal'
import { RetestDialog } from '../components/RetestDialog'
import { TestChart } from '../components/TestChart'
import { plural } from '../components/format'
import { useStore } from '../store/store'

/** Suivi : chiffres, test du mois, graphiques, records, historique (V1 : viewProg). */
export function Progress() {
  const { state: s, update, demo } = useStore()
  const [retest, setRetest] = useState(false)
  const [undo, setUndo] = useState(false)
  const now = new Date()
  const w = weeks(s, now)
  const T = s.tests
  const due = retestDue(s, now)
  const nt = nextTestDate(s)
  const rows = repsPerWeek(s, now, 8)
  const mx = Math.max(1, ...rows.map((r) => r.reps))
  const recs = Object.entries(records(s.hist))
    .filter(([id]) => X[id])
    .sort((a, b) => (a[1].d < b[1].d ? 1 : -1))
  const H = [...s.hist].reverse().slice(0, 30)
  const last = s.hist[s.hist.length - 1]

  return (
    <section className="band">
      <div className="wrap">
        <h1 style={{ fontSize: 'clamp(36px, 9vw, 52px)' }}>Tes progrès</h1>
        <div className="big4">
          <div className="stat">
            <b>{nS(s)}</b>
            <span>séances</span>
          </div>
          <div className="stat">
            <b>{totalReps(s)}</b>
            <span>répétitions au total</span>
          </div>
          <div className="stat">
            <b>{totalMinutes(s)}</b>
            <span>minutes d’effort</span>
          </div>
          <div className="stat">
            <b>{w.best}</b>
            <span>semaines d’affilée (record)</span>
          </div>
        </div>

        <div className="g2" style={{ marginTop: 32 }}>
          <div className="sec">
            <h2>Test du mois</h2>
            <p className="mut">
              {T.length
                ? `${T.length} ${plural(T.length, 'test')} ${plural(T.length, 'fait')}. ${
                    due
                      ? 'C’est l’heure du suivant !'
                      : nt
                        ? `Prochain le ${fdate(nt).replace(/\.$/, '')}.`
                        : ''
                  }`
                : 'Pas encore de test : fais-le pour suivre tes progrès.'}
            </p>
            <div className="row" style={{ marginTop: 10 }}>
              <button className={`btn${due ? ' or' : ''}`} onClick={() => setRetest(true)}>
                Faire le test maintenant
              </button>
            </div>
            <div className="sm">
              {METRICS.map(([k]) => {
                const pts = T.filter((t) => t[k] !== '')
                const lastT = pts[pts.length - 1]
                const first = pts[0]
                const delta = pts.length > 1 ? Number(lastT[k]) - Number(first[k]) : null
                return (
                  <div className="smc" key={k}>
                    <p className="lbl s">{metricLabel(k, lastT)}</p>
                    <b>{lastT ? `${lastT[k]}${metricUnit(k, lastT)}` : '—'}</b>{' '}
                    {delta !== null && (
                      <span className="mut">
                        {delta >= 0 ? '+' : ''}
                        {delta} depuis le début
                      </span>
                    )}
                    <TestChart tests={T} k={k} />
                  </div>
                )
              })}
            </div>
          </div>
          <div className="sec">
            <h2>Répétitions par semaine</h2>
            <p className="mut">Exos en répétitions, 8 dernières semaines.</p>
            <div className="bars">
              {rows.map((r) => (
                <div key={r.start.getTime()} style={{ display: 'contents' }}>
                  <span>
                    {r.start.getDate()} {MON[r.start.getMonth()]}
                  </span>
                  <div className="bt">
                    <i style={{ width: `${Math.round((r.reps / mx) * 100)}%` }} />
                  </div>
                  <span>{r.reps}</span>
                </div>
              ))}
            </div>
            <h2 style={{ marginTop: 32 }}>Records</h2>
            <p className="mut">Ta meilleure série sur chaque exercice.</p>
            {recs.length ? (
              <ul className="recs">
                {recs.map(([id, r]) => (
                  <li key={id}>
                    <span>
                      {X[id].n}
                      <br />
                      <small className="mut">{fdate(r.d)}</small>
                    </span>
                    <b>
                      {r.v}
                      {X[id].t === 's' ? ' s' : ''}
                    </b>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mut" style={{ marginTop: 10 }}>
                Tes records apparaîtront après ta première séance.
              </p>
            )}
          </div>
        </div>

        <div className="sec" style={{ marginTop: 32 }}>
          <h2>Historique</h2>
          {H.length ? (
            <ul className="hist">
              {H.map((h) => {
                const k =
                  h.k === 'full'
                    ? h.day === 'B'
                      ? 'Séance volume'
                      : 'Séance force'
                    : h.k === 'mini'
                      ? 'Mode flemme'
                      : '2 minutes'
                const ex = h.ex
                  .filter((e) => X[e.id])
                  .map(
                    (e) =>
                      `${X[e.id].n}${e.v.length ? ` ${e.v.join('·')}${X[e.id].t === 's' ? ' s' : ''}` : ''}${e.pain ? ' (douleur, arrêté)' : ''}`,
                  )
                  .join(' / ')
                return (
                  <li key={h.ts + h.d}>
                    <div>
                      <b>{k}</b>{' '}
                      <span className="mut">
                        · {fdate(h.d)} · {Math.max(1, Math.round((h.dur || 0) / 60))} min
                      </span>
                      <br />
                      <small>{ex || 'Échauffement'}</small>
                      {h === last && canUndo(s) && !demo && (
                        <>
                          <br />
                          <button
                            className="btn sm"
                            style={{ marginTop: 8 }}
                            onClick={() => setUndo(true)}
                          >
                            Annuler cette séance
                          </button>
                        </>
                      )}
                    </div>
                    <b style={{ whiteSpace: 'nowrap' }}>+{h.xp || 0} XP</b>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mut">Ta première séance apparaîtra ici.</p>
          )}
        </div>
      </div>
      {retest && <RetestDialog onClose={() => setRetest(false)} />}
      {undo && (
        <Modal onClose={() => setUndo(false)} label="Annuler la dernière séance">
          <h2>Annuler la dernière séance ?</h2>
          <p>Elle sera retirée de ton historique, et tes objectifs reviendront comme avant.</p>
          <div className="row" style={{ marginTop: 18 }}>
            <button className="btn" onClick={() => setUndo(false)}>
              Garder
            </button>
            <button
              className="btn or"
              onClick={() => {
                update(undoLast)
                setUndo(false)
              }}
            >
              Annuler la séance
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
