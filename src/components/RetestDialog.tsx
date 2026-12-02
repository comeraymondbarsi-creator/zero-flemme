import { useState } from 'react'
import { X } from '../data/exercises'
import { saveTest, type TestResult } from '../logic/actions'
import { useStore } from '../store/store'
import { Modal } from './Modal'
import { TestForm } from './TestForm'
import { emptyTest, readTest, type TestDraft } from './testDraft'

/** Test du mois : on remesure, on compare, et on saute des niveaux si besoin. */
export function RetestDialog({ onClose }: { onClose: () => void }) {
  const { state, apply, celebrate } = useStore()
  const [draft, setDraft] = useState<TestDraft>(emptyTest)
  const [err, setErr] = useState('')
  const [res, setRes] = useState<TestResult | null>(null)
  if (!state.profile) return null
  return (
    <Modal onClose={onClose} label="Test du mois">
      {!res ? (
        <>
          <h2>Test du mois</h2>
          <TestForm equip={state.profile.equip} value={draft} onChange={setDraft} />
          <p className="err" role="alert">
            {err}
          </p>
          <div className="row" style={{ marginTop: 16 }}>
            <button
              className="btn ink"
              onClick={() => {
                const t = readTest(draft)
                if (!t) {
                  setErr('Remplis au moins un test.')
                  return
                }
                const r = apply((s) => saveTest(s, t))
                setRes(r)
                celebrate(r)
              }}
            >
              Enregistrer
            </button>
            <button className="btn" onClick={onClose}>
              Plus tard
            </button>
          </div>
        </>
      ) : (
        <>
          <h2>Test enregistré</h2>
          {res.cmp.length ? (
            <ul className="rules">
              {res.cmp.map((c) => (
                <li key={c.k}>
                  {c.label} : {c.prev} → <b>{c.cur}</b>
                  {c.cur > c.prev ? ' · record battu !' : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p>C’est ton point de départ. Rendez-vous dans 4 semaines pour comparer.</p>
          )}
          {res.ups.length > 0 && (
            <p style={{ marginTop: 12 }}>
              <b>Tu as sauté des niveaux :</b> {res.ups.map((id) => X[id].n).join(', ')}.
            </p>
          )}
          <div className="row" style={{ marginTop: 18 }}>
            <button className="btn ink full" onClick={onClose}>
              Super
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
