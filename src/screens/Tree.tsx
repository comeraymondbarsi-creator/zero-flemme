import { useState } from 'react'
import { CAT, EQ, LAD, ORDER, X, type Equip } from '../data/exercises'
import { avail, tgtTxt, uniS } from '../logic/exercise'
import { ExerciseSheet } from '../components/ExerciseSheet'
import { useStore } from '../store/store'

/** Arbre de compétences (V1 : viewTree). */
export function Tree() {
  const { state: s } = useStore()
  const [sheet, setSheet] = useState<string | null>(null)
  const eq = s.profile!.equip
  return (
    <section className="band">
      <div className="wrap">
        <h1 style={{ fontSize: 'clamp(36px, 9vw, 52px)' }}>Ton arbre de compétences</h1>
        <p className="mut" style={{ maxWidth: '62ch', marginTop: 6 }}>
          Chaque branche monte du plus facile (en bas) au plus dur (en haut). Touche un exercice
          pour voir l’animation et comment le faire. Les exos en pointillés demandent du matériel
          que tu n’as pas encore indiqué.
        </p>
        <div className="tree">
          {ORDER.map((c) => {
            const L = LAD[c]
            const cur = s.prog[c].rung
            const ci = L.indexOf(cur)
            return (
              <div className="br" key={c}>
                <h3>{CAT[c][0]}</h3>
                <p className="mut">{CAT[c][1]}</p>
                <div className="nodes">
                  {L.map((id, i) => {
                    const x = X[id]
                    let st: string
                    let info: string
                    if (!avail(id, eq)) {
                      st = 'na'
                      info =
                        'Il faut ' +
                        x.eq
                          .split(',')
                          .filter((e) => !eq.includes(e as Equip))
                          .map((e) => EQ[e as Equip])
                          .join(' et ')
                    } else if (i < ci) {
                      st = 'done'
                      info = 'Débloqué'
                    } else if (i === ci) {
                      st = 'cur'
                      info = `Actuel · objectif ${tgtTxt(id, s.prog[c].target)}${uniS(x)} par série`
                    } else {
                      st = 'lock'
                      info = 'Verrouillé'
                    }
                    return (
                      <button key={id} className={`nd ${st}`} onClick={() => setSheet(id)}>
                        <span className="dot">{st === 'done' ? '✓' : i + 1}</span>
                        <span>
                          <b>{x.n}</b>
                          <small>{info}</small>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      {sheet && <ExerciseSheet id={sheet} s={s} onClose={() => setSheet(null)} />}
    </section>
  )
}
