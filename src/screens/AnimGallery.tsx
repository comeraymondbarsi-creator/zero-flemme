import { ANIMS, errorPoses } from '../anim/poses'
import { demoTimes } from '../anim/rig'
import { FIN, GUIDE, WU, X } from '../data/exercises'
import { Figure } from '../components/Figure'

/**
 * Page de contrôle (dev seulement) : chaque animation, image par image.
 * Adresse : #/anims (ou ?only=p4,g2#/anims). Utilisée par `npm run capture` (Playwright).
 */
export default function AnimGallery() {
  const only = new URLSearchParams(location.search).get('only')
  const items = [
    ...Object.values(X).map((x) => [x.id, x.n]),
    ...WU.map((w) => [w.id, w.n]),
    ...FIN.map((f) => [f.id, f.n]),
  ].filter(([id]) => !only || only.split(',').includes(id))
  return (
    <main className="band gallery">
      <h1>Animations</h1>
      {items.map(([id, n]) => {
        const t = demoTimes(ANIMS[id])
        const g = GUIDE[id]
        return (
          <section key={id} data-anim={id} className="gal-card">
            <h2>
              {id} · {n}
            </h2>
            <p className="mut">Le cycle en 4 images</p>
            <div className="gal-row">
              {[0, 0.25, 0.5, 0.75].map((at) => (
                <Figure key={at} id={id} at={at} label={`${n} à ${at * 100} %`} />
              ))}
            </div>
            <p className="mut">Départ · Milieu · Retour (avec repères)</p>
            <div className="gal-row three">
              {(['start', 'mid', 'back'] as const).map((c, i) => (
                <Figure key={c} id={id} at={t[i]} cues={c} label={`${n} ${c}`} />
              ))}
            </div>
            {g && (
              <>
                <p className="mut">Erreurs : ✗ puis ✓</p>
                <div className="gal-row">
                  {g.errors.flatMap((e) => {
                    const p = errorPoses(id, e.id)
                    return p
                      ? [
                          <Figure key={`${e.id}b`} id={id} pose={p.bad} label={e.bad} />,
                          <Figure key={`${e.id}g`} id={id} pose={p.good} label={e.fix} />,
                        ]
                      : []
                  })}
                </div>
              </>
            )}
          </section>
        )
      })}
    </main>
  )
}
