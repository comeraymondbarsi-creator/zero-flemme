import { ANIMS } from '../anim/poses'
import { FIN, WU, X } from '../data/exercises'
import { Figure } from '../components/Figure'

/** Page de contrôle (dev seulement) : chaque animation + 3 images fixes. Adresse : #/anims */
export default function AnimGallery() {
  const only = new URLSearchParams(location.search).get('only')
  const items = [
    ...Object.values(X).map((x) => [x.id, x.n]),
    ...WU.map((w) => [w.id, w.n]),
    ...FIN.map((f) => [f.id, f.n]),
  ].filter(([id]) => !only || only.split(',').includes(id))
  return (
    <main className="band">
      <h1>Animations</h1>
      {items.map(([id, n]) => {
        const s = ANIMS[id]
        const m = s.tempo ? s.tempo[0] / (s.tempo[0] + s.tempo[1]) : 0.5
        return (
          <figure
            key={id}
            style={{ margin: '10px 0', background: 'var(--panel)', borderRadius: 12, padding: 6 }}
          >
            <figcaption style={{ fontSize: 13, fontWeight: 600 }}>
              {id} · {n}
            </figcaption>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
              <Figure id={id} play label={n} />
              <Figure id={id} at={0} />
              <Figure id={id} at={m / 2} />
              <Figure id={id} at={m} />
            </div>
          </figure>
        )
      })}
    </main>
  )
}
