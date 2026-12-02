import { CAT, EQ, FIN, GUIDE, LAD, WU, X, type Equip } from '../data/exercises'
import { range, tgtTxt, uniS } from '../logic/exercise'
import type { State } from '../logic/state'
import { CommonErrors, Demo, GuideBullets, VideoLink } from './Demo'
import { Modal } from './Modal'

/** Le contenu d'une fiche : démo en 3 temps, puces, erreurs fréquentes, vidéo. */
export function MoveGuide({ id, compact }: { id: string; compact?: boolean }) {
  const x = X[id]
  const simple = [...WU, ...FIN].find((m) => m.id === id)
  return (
    <>
      <Demo id={id} compact={compact} />
      {GUIDE[id] ? (
        <GuideBullets id={id} />
      ) : (
        <p className="how" style={{ marginTop: 12 }}>
          {simple?.how}
        </p>
      )}
      {x && GUIDE[id] && (
        <>
          <h3 className="sub">Erreurs fréquentes</h3>
          <CommonErrors id={id} />
          <div className="row" style={{ marginTop: 12 }}>
            <VideoLink id={id} />
          </div>
        </>
      )}
    </>
  )
}

/** Fiche d'un exercice. */
export function ExerciseSheet({ id, s, onClose }: { id: string; s: State; onClose: () => void }) {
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
      <MoveGuide id={id} />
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
