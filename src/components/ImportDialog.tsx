import { useRef, useState } from 'react'
import { nS } from '../logic/weeks'
import { ImportError, parseImport, type State } from '../logic/state'
import { pasteText, readFile } from '../services/files'
import { useStore } from '../store/store'
import { Modal } from './Modal'

/** Importer : accepte le JSON de « Copier mes données » (V1) ou un fichier d'export. */
export function ImportDialog({ onClose, onDone }: { onClose: () => void; onDone?: () => void }) {
  const { replace, state } = useStore()
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [found, setFound] = useState<State | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const check = (t: string) => {
    setErr('')
    setFound(null)
    try {
      setFound(parseImport(t))
    } catch (e) {
      setErr(e instanceof ImportError ? e.message : 'Impossible de lire ces données.')
    }
  }

  const hasData = !!state.profile || state.hist.length > 0

  return (
    <Modal onClose={onClose} label="Importer mes données">
      <h2>Importer mes données</h2>
      {!found ? (
        <>
          <p>
            Dans la V1 : onglet <b>Profil</b>, bouton <b>« Copier mes données »</b>. Puis colle le
            texte ici (appui long → Coller), ou choisis un fichier de sauvegarde.
          </p>
          <textarea
            aria-label="Données à importer"
            style={{ marginTop: 12 }}
            value={text}
            placeholder='{"v":1,"created":"…","profile":{…}}'
            onChange={(e) => setText(e.target.value)}
          />
          <div className="row" style={{ marginTop: 10 }}>
            <button
              className="btn sm"
              onClick={async () => {
                const t = await pasteText()
                if (t) setText(t)
                else
                  setErr(
                    'Le collage automatique n’est pas permis ici : fais un appui long dans la case, puis « Coller ».',
                  )
              }}
            >
              Coller
            </button>
            <button className="btn sm" onClick={() => file.current?.click()}>
              Choisir un fichier
            </button>
            <input
              ref={file}
              type="file"
              accept=".json,application/json,text/plain"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (!f) return
                const t = await readFile(f)
                setText(t)
                check(t)
                e.target.value = ''
              }}
            />
          </div>
          <p className="err" role="alert">
            {err}
          </p>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn ink" onClick={() => check(text)} disabled={!text.trim()}>
              Vérifier
            </button>
            <button className="btn" onClick={onClose}>
              Annuler
            </button>
          </div>
        </>
      ) : (
        <>
          <p>
            Données trouvées : <b>{found.profile?.name ?? 'sans profil'}</b> · {nS(found)} séance
            {nS(found) > 1 ? 's' : ''} · {found.tests.length} test
            {found.tests.length > 1 ? 's' : ''} · {Object.keys(found.badges).length} badge
            {Object.keys(found.badges).length > 1 ? 's' : ''}.
          </p>
          {hasData && (
            <p className="note p">
              <span>
                Ça remplace les données actuelles de cette appli. Une copie de secours est gardée
                sur le téléphone.
              </span>
            </p>
          )}
          <div className="row" style={{ marginTop: 18 }}>
            <button
              className="btn ink big"
              onClick={async () => {
                await replace(found)
                onDone?.()
                onClose()
              }}
            >
              Importer
            </button>
            <button className="btn" onClick={() => setFound(null)}>
              Retour
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
