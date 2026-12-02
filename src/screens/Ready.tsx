import { CAT, DAYL, LAD, ORDER, X } from '../data/exercises'
import { plan } from '../logic/plan'
import type { PlayerKind } from '../logic/player'
import { Figure } from '../components/Figure'
import { useStore } from '../store/store'

/** Fin de l'onboarding : niveau de départ par catégorie. */
export function Ready({
  onStart,
  onHome,
}: {
  onStart: (k: PlayerKind) => void
  onHome: () => void
}) {
  const { state: s } = useStore()
  const P = s.profile!
  const p = plan(s, 'full')
  return (
    <>
      <section className="band hot">
        <div className="narrow">
          <h1 style={{ fontSize: 'clamp(44px, 12vw, 72px)', marginTop: 6 }}>
            Ton programme est prêt
          </h1>
          <p style={{ fontSize: 18, fontWeight: 500, marginTop: 10 }}>
            {P.days.length} séances par semaine ({P.days.map((d) => DAYL[d]).join(', ')}), environ{' '}
            {Math.round(p.est / 60)} minutes, à {P.time}.
          </p>
        </div>
      </section>
      <section className="band">
        <div className="narrow">
          <h2 style={{ fontSize: 32 }}>Ton niveau de départ</h2>
          <ul className="exl" style={{ borderTopColor: 'var(--line)' }}>
            {ORDER.map((c) => {
              const id = s.prog[c].rung
              return (
                <li key={c} style={{ borderBottomColor: 'var(--line)' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '52px 1fr',
                      gap: 12,
                      alignItems: 'center',
                      padding: '8px 0',
                    }}
                  >
                    <Figure id={id} still className="mini-fig" label={X[id].n} />
                    <div>
                      <b>{CAT[c][0]}</b> · {X[id].n}{' '}
                      <span className="mut">
                        (niveau {LAD[c].indexOf(id) + 1} sur {LAD[c].length})
                      </span>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="mut" style={{ marginTop: 16 }}>
            L’app suit tes résultats à chaque série. Quand tu réussis tout, l’objectif monte. Au
            bout, l’exercice suivant se débloque. Si c’est trop dur, elle ajuste.
          </p>
          <ul className="rules" style={{ marginTop: 16 }}>
            <li>La technique d’abord.</li>
            <li>Douleur dans une articulation = on arrête l’exo.</li>
            <li>Bien dormir et manger à sa faim, c’est là que le muscle se construit.</li>
          </ul>
          <div className="row" style={{ marginTop: 24 }}>
            <button className="btn ink big" onClick={() => onStart('full')}>
              Lancer ma première séance
            </button>
            <button className="btn" onClick={onHome}>
              Voir l’accueil
            </button>
          </div>
        </div>
      </section>
    </>
  )
}
