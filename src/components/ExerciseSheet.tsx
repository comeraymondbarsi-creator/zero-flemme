import { useState } from 'react'
import { CAT, EQ, FIN, LAD, WU, X, type Equip } from '../data/exercises'
import { range, tgtTxt, uniS } from '../logic/exercise'
import type { State } from '../logic/state'
import { Figure } from './Figure'
import { useReducedMotion } from './hooks'
import { Modal } from './Modal'

/** Fiche d'un exercice : animation, explication, astuce, matériel. */
export function ExerciseSheet({ id, s, onClose }: { id: string; s: State; onClose: () => void }) {
  const reduced = useReducedMotion()
  const [play, setPlay] = useState(false)
  const x = X[id]
  const simple = [...WU, ...FIN].find((m) => m.id === id)
  const name = x?.n ?? simple?.n ?? id
  const cur = x && s.profile ? s.prog[x.c] : null
  return (
    <Modal onClose={onClose} label={name}>
      <h2>{name}</h2>
      {x ? (
        <p className="mut">
          {CAT[x.c][0]} · niveau {LAD[x.c].indexOf(id) + 1} sur {LAD[x.c].length} ·{' '}
          {x.t === 's' ? 'en secondes' : 'en répétitions'}
          {uniS(x)}
        </p>
      ) : (
        <p className="mut">{WU.some((w) => w.id === id) ? 'Échauffement' : 'Défi cardio'}</p>
      )}
      <Figure id={id} className="sheet-fig" play={play} label={`Animation : ${name}`} />
      {reduced && (
        <button className="btn sm anim-btn" onClick={() => setPlay((p) => !p)}>
          {play ? 'Arrêter l’animation' : 'Voir le mouvement'}
        </button>
      )}
      <p className="how" style={{ marginTop: 12 }}>
        {x?.how ?? simple?.how}
      </p>
      {x && (
        <p style={{ marginTop: 10 }}>
          <b>Astuce :</b> {x.tip}
        </p>
      )}
      {x?.eq && (
        <p className="mut" style={{ marginTop: 10 }}>
          Matériel :{' '}
          {x.eq
            .split(',')
            .map((e) => EQ[e as Equip])
            .join(' et ')}
        </p>
      )}
      {x && cur && cur.rung === id && s.profile && (
        <p className="note p">
          <span>
            Ton objectif actuel : <b>{tgtTxt(id, cur.target)}</b>
            {uniS(x)} par série. Au-dessus de {range(id, s.profile.goal)[1]}
            {x.t === 's' ? ' s' : ''}, l’exercice suivant se débloque.
          </span>
        </p>
      )}
      <p className="mut" style={{ marginTop: 12, fontSize: 14 }}>
        La technique d’abord. Douleur dans une articulation (genou, épaule, poignet, dos) : on
        arrête cet exo.
      </p>
      <div className="row" style={{ marginTop: 18 }}>
        <button className="btn ink full" onClick={onClose}>
          Fermer
        </button>
      </div>
    </Modal>
  )
}
