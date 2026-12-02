import { useState } from 'react'
import { createPortal } from 'react-dom'
import { CAT, EQN, X } from '../data/exercises'
import { tgtTxt, uniS } from '../logic/exercise'
import { equipFor, plan, warmSteps } from '../logic/plan'
import type { PlayerKind } from '../logic/player'
import { Figure } from '../components/Figure'
import { useBackClose } from '../components/hooks'
import { Toggle } from '../components/ui'
import { voiceSupported } from '../services/voice'
import { useStore } from '../store/store'

/**
 * Écran « Prépare-toi » : rien ne tourne ici. On regarde la séance, on prépare son matériel,
 * on règle la voix, puis « Je suis prêt » lance le décompte 5-4-3-2-1.
 */
export function Prepare({
  kind,
  onGo,
  onClose,
}: {
  kind: PlayerKind
  onGo: (k: PlayerKind) => void
  onClose: () => void
}) {
  const { state: s, update } = useStore()
  const [checked, setChecked] = useState<string[]>([])
  useBackClose(true, onClose)
  const p = plan(s, kind === 'just2' ? 'full' : kind)
  const title =
    kind === 'just2'
      ? 'Juste 2 minutes'
      : kind === 'mini'
        ? 'Mode flemme'
        : p.day === 'A'
          ? 'Séance force'
          : 'Séance volume'
  const summary =
    kind === 'just2'
      ? '2 minutes d’échauffement, puis tu choisis : continuer ou t’arrêter.'
      : `Environ ${Math.max(1, Math.round(p.est / 60))} min · ${p.rounds} tour${p.rounds > 1 ? 's' : ''}${
          p.warm ? ' · échauffement compris' : ''
        }${p.fin ? ' · défi cardio à la fin' : ''}`
  const gear = kind === 'just2' ? [] : equipFor(p.items.map((it) => it.id))
  const list = [...gear.map((e) => EQN[e]), 'Une bouteille d’eau', 'De la place au sol']
  const allOk = list.every((l) => checked.includes(l))
  const set = (patch: Partial<typeof s>) => update((st) => ({ ...st, ...patch }))

  return createPortal(
    <div className="ov prep" role="dialog" aria-modal="true" aria-label="Prépare-toi">
      <div className="prep-body">
        <p className="lab">Prépare-toi</p>
        <h1 className="exn">{title}</h1>
        <p className="prep-sum">{summary}</p>

        <ul className="prep-list">
          {kind === 'just2'
            ? warmSteps(s.hist.length).map(
                (w) =>
                  w.k === 'warm' && (
                    <li key={w.id}>
                      <Figure id={w.id} className="prep-fig" label={w.n} />
                      <span>
                        <b>{w.n}</b>
                        <small>{w.dur} secondes</small>
                      </span>
                    </li>
                  ),
              )
            : p.items.map((it) => (
                <li key={it.c}>
                  <Figure id={it.id} className="prep-fig" label={X[it.id].n} />
                  <span>
                    <b>{X[it.id].n}</b>
                    <small>
                      {CAT[it.c][0]}
                      {it.main ? '' : ' · volume'}
                    </small>
                  </span>
                  <span className="tg">
                    {p.rounds} × {tgtTxt(it.id, it.tgt)}
                    <small>{uniS(X[it.id]).trim()}</small>
                  </span>
                </li>
              ))}
        </ul>

        <h2 className="prep-h">À préparer</h2>
        <div className="checklist" role="group" aria-label="Matériel à préparer">
          {list.map((l) => {
            const on = checked.includes(l)
            return (
              <label key={l} className={`check${on ? ' on' : ''}`}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => setChecked((c) => (on ? c.filter((x) => x !== l) : [...c, l]))}
                />
                <span className="box" aria-hidden="true">
                  {on ? '✓' : ''}
                </span>
                {l}
              </label>
            )
          })}
        </div>
        {allOk && <p className="qdone">Tout est prêt ✓</p>}

        <h2 className="prep-h">Réglages rapides</h2>
        <div className="prep-set">
          <Toggle
            label="Coach vocal"
            help={
              voiceSupported() ? 'Il annonce les exos et compte avec toi.' : 'Pas disponible ici.'
            }
            checked={s.voice}
            onChange={(v) => set({ voice: v })}
          />
          <Toggle
            label="Métronome"
            help="Bip grave : descends. Bip aigu : remonte."
            checked={s.metro}
            onChange={(v) => set({ metro: v })}
          />
          <Toggle
            label="Enchaînement automatique"
            help="Les exos chronométrés démarrent tout seuls, sans attendre « Go »."
            checked={s.autoChain}
            onChange={(v) => set({ autoChain: v })}
          />
        </div>
      </div>
      <div className="prep-actions">
        <button className="btn ink big full" onClick={() => onGo(kind)}>
          Je suis prêt
        </button>
        <button className="btn full" onClick={onClose}>
          Pas maintenant
        </button>
      </div>
    </div>,
    document.body,
  )
}
