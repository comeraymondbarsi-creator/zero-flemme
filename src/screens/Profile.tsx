import { useEffect, useState } from 'react'
import { DAYL } from '../data/exercises'
import { resetAll, updateProfile, type OnboardingForm } from '../logic/actions'
import { dkey, fdate } from '../logic/dates'
import { buildIcs } from '../logic/ics'
import { exportData, type State, type Theme } from '../logic/state'
import { nS } from '../logic/weeks'
import { backupState, loadBackup } from '../db/db'
import { ImportDialog } from '../components/ImportDialog'
import { Modal } from '../components/Modal'
import { Chips, Toggle } from '../components/ui'
import { copyText, downloadText, shareOrDownload } from '../services/files'
import {
  askNotif,
  notifPermission,
  notifSupported,
  setPeriodicReminder,
  showNotif,
} from '../services/notify'
import { say, voiceSupported } from '../services/voice'
import { useStore } from '../store/store'
import { EquipPicker, GoalPicker, RhythmFields } from './Onboarding'

export const APP_VERSION = '2.1.0'

const appUrl = () => `${location.origin}${import.meta.env.BASE_URL}`

export function Profile() {
  const { state: s, update, replace, demo, exitDemo, saveError } = useStore()
  const P = s.profile!
  const [form, setForm] = useState<OnboardingForm>(() => ({
    ...P,
    equip: [...P.equip],
    days: [...P.days],
  }))
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [importing, setImporting] = useState(false)
  const [reset, setReset] = useState(false)
  const [copyMsg, setCopyMsg] = useState('')
  const [icsMsg, setIcsMsg] = useState('')
  const [notifMsg, setNotifMsg] = useState('')
  const [backup, setBackup] = useState<{ state: State; at: number } | null>(null)
  const [restore, setRestore] = useState(false)
  const set = (p: Partial<OnboardingForm>) => {
    setMsg('')
    setForm((f) => ({ ...f, ...p }))
  }
  useEffect(() => {
    loadBackup()
      .then(setBackup)
      .catch(() => setBackup(null))
  }, [s])

  const save = () => {
    if (!form.days.length) {
      setErr('Choisis au moins un jour.')
      return
    }
    setErr('')
    update((st) =>
      updateProfile(st, {
        ...form,
        name: form.name.trim().slice(0, 24) || P.name,
        time: form.time || P.time,
      }),
    )
    setMsg('Enregistré.')
  }

  const setFlag = (
    p: Partial<Pick<State, 'voice' | 'metro' | 'sound' | 'theme' | 'notif' | 'autoChain'>>,
  ) => update((st) => ({ ...st, ...p }))

  const toggleNotif = async (on: boolean) => {
    setNotifMsg('')
    if (!on) {
      setFlag({ notif: false })
      await setPeriodicReminder(false)
      return
    }
    const perm = await askNotif()
    if (perm !== 'granted') {
      setNotifMsg(
        perm === 'unsupported'
          ? 'Ton navigateur ne gère pas les notifications ici. Sur iPhone, installe d’abord l’appli sur l’écran d’accueil.'
          : 'Notifications refusées. Tu peux les autoriser dans les réglages du téléphone. Le rappel calendrier marche toujours.',
      )
      return
    }
    setFlag({ notif: true })
    const bg = await setPeriodicReminder(true)
    await showNotif('Rappels activés', 'Tu seras prévenu à l’heure de ta séance, les jours prévus.')
    setNotifMsg(
      bg
        ? 'C’est activé, même quand l’appli est fermée (quand le téléphone le permet).'
        : 'C’est activé quand l’appli est ouverte ou en arrière-plan. Pour un rappel sûr à 100 %, ajoute aussi le rappel au calendrier.',
    )
  }

  return (
    <section className="band">
      <div className="narrow">
        <h1 style={{ fontSize: 'clamp(36px, 9vw, 52px)' }}>Profil</h1>
        {demo && (
          <p className="note p">
            <span>Mode démo : rien n’est enregistré.</span>
            <button className="btn sm" onClick={exitDemo}>
              Quitter la démo
            </button>
          </p>
        )}
        <div className="fld">
          <label htmlFor="f-name">Prénom ou pseudo</label>
          <input
            id="f-name"
            type="text"
            maxLength={24}
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </div>
        <div className="fld">
          <span className="lbl">Matériel</span>
          <EquipPicker value={form.equip} onChange={(equip) => set({ equip })} />
        </div>
        <RhythmFields form={form} set={set} />
        <div className="fld">
          <span className="lbl">Objectif</span>
          <GoalPicker value={form.goal} onChange={(goal) => set({ goal })} />
        </div>
        <div className="row">
          <button className="btn ink big" onClick={save}>
            Enregistrer
          </button>
          <span className="okmsg" role="status">
            {msg}
          </span>
        </div>
        <p className="err" role="alert">
          {err}
        </p>

        <h2 style={{ fontSize: 32, marginTop: 40 }}>Pendant la séance</h2>
        <Toggle
          label="Coach vocal"
          help={
            voiceSupported()
              ? 'Annonce les exos, les repos et le chrono.'
              : 'Pas disponible sur ce navigateur.'
          }
          checked={s.voice}
          onChange={(v) => {
            setFlag({ voice: v })
            if (v) say('Salut ! Je suis ton coach. On y va ?')
          }}
        />
        <Toggle
          label="Bips et vibrations"
          help="Bips 3-2-1 à la fin des chronos."
          checked={s.sound}
          onChange={(v) => setFlag({ sound: v })}
        />
        <Toggle
          label="Métronome de tempo"
          help="Un bip grave pour descendre (2 s), un bip aigu pour remonter (1 s)."
          checked={s.metro}
          onChange={(v) => setFlag({ metro: v })}
        />
        <Toggle
          label="Enchaînement automatique"
          help="Désactivé : chaque exo chronométré attend que tu touches « Go ». Activé : tout s’enchaîne tout seul."
          checked={s.autoChain}
          onChange={(v) => setFlag({ autoChain: v })}
        />
        <div className="fld">
          <span className="lbl">Thème</span>
          <Chips<Theme>
            label="Thème"
            options={[
              ['auto', 'Auto'],
              ['light', 'Clair'],
              ['dark', 'Sombre'],
            ]}
            value={s.theme}
            onChange={(theme) => setFlag({ theme })}
          />
        </div>

        <h2 style={{ fontSize: 32, marginTop: 40 }}>Ton rappel anti-flemme</h2>
        <p style={{ marginTop: 8 }}>
          Les <b>{P.days.map((d) => DAYL[d]).join(', ')}</b> à <b>{P.time}</b> : quand ça sonne,
          ouvre l’appli et lance « Juste 2 minutes ». Rien d’autre à décider.
        </p>
        <div className="row" style={{ marginTop: 14 }}>
          <button
            className="btn ink"
            onClick={async () => {
              const r = await shareOrDownload(
                'zero-flemme-rappel.ics',
                buildIcs(P, appUrl()),
                'text/calendar',
              )
              setIcsMsg(
                r === 'downloaded'
                  ? 'Fichier téléchargé : ouvre-le pour l’ajouter à ton calendrier (le rappel se répète chaque semaine).'
                  : 'Choisis « Calendrier » pour ajouter le rappel.',
              )
            }}
          >
            Ajouter le rappel au calendrier
          </button>
        </div>
        <p className="mut" role="status" style={{ marginTop: 8 }}>
          {icsMsg}
        </p>
        {notifSupported() ? (
          <Toggle
            label="Notifications"
            help={
              notifPermission() === 'denied'
                ? 'Bloquées dans les réglages du téléphone.'
                : 'Te prévient à l’heure prévue si tu n’as pas encore bougé.'
            }
            checked={s.notif && notifPermission() === 'granted'}
            onChange={toggleNotif}
          />
        ) : (
          <p className="mut" style={{ marginTop: 8 }}>
            Notifications non disponibles ici (sur iPhone : installe d’abord l’appli sur l’écran
            d’accueil).
          </p>
        )}
        <p className="mut" role="status">
          {notifMsg}
        </p>

        <h2 style={{ fontSize: 32, marginTop: 40 }}>Les règles du jeu</h2>
        <ul className="rules">
          <li>La technique d’abord : une répétition propre vaut mieux que trois bâclées.</li>
          <li>
            Courbatures dans les muscles, c’est normal. <b>Douleur dans une articulation</b> (genou,
            épaule, poignet, dos) : tu arrêtes cet exo (bouton « Douleur » pendant la séance). Si ça
            dure, parles-en à un adulte ou à un médecin.
          </li>
          <li>
            <b>Dormir et manger à ta faim</b> comptent autant que les séances : c’est là que le
            muscle se construit.
          </li>
          <li>
            Pas besoin de compléments ni de régime : à ton âge, la régularité fait tout le travail.
          </li>
          <li>Bois de l’eau, et garde au moins un jour de repos par semaine.</li>
        </ul>

        <h2 style={{ fontSize: 32, marginTop: 40 }}>Sauvegarde</h2>
        <p style={{ marginTop: 8 }}>
          {demo
            ? 'Mode démo : rien n’est enregistré.'
            : saveError
              ? 'Attention : l’enregistrement a échoué (navigation privée ou stockage plein ?). Exporte tes données.'
              : `Tes données sont enregistrées sur ce téléphone (${nS(s)} séance${nS(s) > 1 ? 's' : ''}). Elles ne partent nulle part.`}
        </p>
        <div className="row" style={{ marginTop: 16 }}>
          <button
            className="btn"
            onClick={() => downloadText(`zero-flemme-${dkey(new Date())}.json`, exportData(s))}
          >
            Exporter (fichier)
          </button>
          <button
            className="btn"
            onClick={async () =>
              setCopyMsg(
                (await copyText(exportData(s)))
                  ? 'Copié !'
                  : 'Copie impossible ici : utilise « Exporter ».',
              )
            }
          >
            Copier mes données
          </button>
          <button className="btn" onClick={() => setImporting(true)}>
            Importer
          </button>
        </div>
        <p className="mut" role="status" style={{ marginTop: 8 }}>
          {copyMsg}
        </p>
        <p className="mut" style={{ marginTop: 8 }}>
          « Importer » accepte aussi le texte de « Copier mes données » de la V1. Pense à exporter
          de temps en temps : si tu effaces les données du navigateur, tout part avec.
        </p>
        <div className="row" style={{ marginTop: 16 }}>
          {backup && !demo && (
            <button className="btn" onClick={() => setRestore(true)}>
              Restaurer la copie de secours
            </button>
          )}
          <button className="btn" onClick={() => setReset(true)}>
            Tout recommencer
          </button>
        </div>

        <h2 style={{ fontSize: 32, marginTop: 40 }}>À propos</h2>
        <p className="mut" style={{ marginTop: 8 }}>
          Zéro Flemme {APP_VERSION} · marche sans internet · aucune donnée envoyée.
        </p>
        <div className="row" style={{ marginTop: 12 }}>
          <button
            className="btn sm"
            onClick={async () => {
              try {
                const reg = await navigator.serviceWorker?.getRegistration()
                await reg?.update()
                setMsg('')
                setCopyMsg('')
                setIcsMsg(
                  reg
                    ? 'Recherche faite : si une mise à jour existe, un bandeau va apparaître.'
                    : 'Mises à jour automatiques indisponibles ici.',
                )
              } catch {
                setIcsMsg('Pas de connexion : réessaie plus tard.')
              }
            }}
          >
            Chercher une mise à jour
          </button>
        </div>
      </div>

      {importing && <ImportDialog onClose={() => setImporting(false)} />}
      {reset && (
        <Modal onClose={() => setReset(false)} label="Tout recommencer">
          <h2>Tout recommencer ?</h2>
          <p>
            Ton profil, tes séances, tes badges et tes tests seront effacés. Une copie de secours
            est gardée sur le téléphone (bouton « Restaurer » ensuite).
          </p>
          <div className="row" style={{ marginTop: 18 }}>
            <button className="btn" onClick={() => setReset(false)}>
              Annuler
            </button>
            <button
              className="btn or"
              onClick={async () => {
                setReset(false)
                if (demo) {
                  exitDemo()
                  return
                }
                await backupState(s)
                update((st) => resetAll(st))
              }}
            >
              Oui, tout effacer
            </button>
          </div>
        </Modal>
      )}
      {restore && backup && (
        <Modal onClose={() => setRestore(false)} label="Restaurer la copie de secours">
          <h2>Restaurer ?</h2>
          <p>
            Copie du {fdate(dkey(new Date(backup.at)))} :{' '}
            {backup.state.profile?.name ?? 'sans profil'} · {nS(backup.state)} séances. Les données
            actuelles deviendront à leur tour la copie de secours.
          </p>
          <div className="row" style={{ marginTop: 18 }}>
            <button className="btn" onClick={() => setRestore(false)}>
              Annuler
            </button>
            <button
              className="btn or"
              onClick={async () => {
                setRestore(false)
                await replace(backup.state)
              }}
            >
              Restaurer
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
