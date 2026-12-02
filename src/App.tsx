import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { IconChart, IconToday, IconTree, IconUser } from './components/Icons'
import { RewardOverlay } from './components/RewardOverlay'
import { UpdateBanner } from './components/UpdateBanner'
import { useReminders } from './components/useReminders'
import { startPlayer, type PlayerKind, type PlayerState } from './logic/player'
import { lvl, totalXP } from './logic/xp'
import { Player } from './player/Player'
import { runEffects } from './player/effects'
import { Home } from './screens/Home'
import { Onboarding } from './screens/Onboarding'
import { Prepare } from './screens/Prepare'
import { Profile } from './screens/Profile'
import { Progress } from './screens/Progress'
import { Ready } from './screens/Ready'
import { Tree } from './screens/Tree'
import { unlockAudio } from './services/audio'
import { useStore } from './store/store'

const AnimGallery = import.meta.env.DEV ? lazy(() => import('./screens/AnimGallery')) : null

type Tab = 'home' | 'tree' | 'prog' | 'me'
const HASH: Record<Tab, string> = { home: '#/', tree: '#/arbre', prog: '#/progres', me: '#/profil' }
const TABS: [Tab, string, () => React.JSX.Element][] = [
  ['home', 'Aujourd’hui', IconToday],
  ['tree', 'Arbre', IconTree],
  ['prog', 'Progrès', IconChart],
  ['me', 'Profil', IconUser],
]

const tabFromHash = (): Tab => {
  const h = location.hash
  return (Object.keys(HASH) as Tab[]).find((t) => HASH[t] === h) ?? 'home'
}

function useTheme(theme: 'auto' | 'light' | 'dark') {
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'auto') delete root.dataset.theme
    else root.dataset.theme = theme
    const apply = () => {
      const dark =
        theme === 'dark' ||
        (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
      document
        .querySelectorAll('meta[name="theme-color"]')
        .forEach((m) => m.setAttribute('content', dark ? '#170f0b' : '#ffffff'))
    }
    apply()
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener?.('change', apply)
    return () => mq.removeEventListener?.('change', apply)
  }, [theme])
}

export default function App() {
  const { state, ready, demo, exitDemo } = useStore()
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [fresh, setFresh] = useState(false)
  const [session, setSession] = useState<PlayerState | null>(null)
  // écran « Prépare-toi » avant toute séance
  const [prep, setPrep] = useState<PlayerKind | null>(null)
  useTheme(state.theme)
  useReminders(state, demo)

  useEffect(() => {
    const on = () => setTab(tabFromHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = (t: Tab) => {
    setFresh(false)
    if (location.hash !== HASH[t]) location.hash = HASH[t]
    setTab(t)
    window.scrollTo(0, 0)
  }

  // lancement d'une séance : dans le clic, pour que le son et la voix soient autorisés (iPhone)
  const start = useCallback(
    (kind: PlayerKind) => {
      if (!state.profile) return
      unlockAudio()
      const { ps, fx } = startPlayer(state, kind, Date.now())
      runEffects(fx, state)
      setFresh(false)
      setSession(ps)
    },
    [state],
  )

  // raccourci de l'icône (appui long) : « Juste 2 minutes »
  useEffect(() => {
    if (!ready || !state.profile) return
    const q = new URLSearchParams(location.search)
    if (q.get('go') !== 'just2') return
    history.replaceState(history.state, '', location.pathname + location.hash)
    const t = window.setTimeout(() => setPrep('just2'), 0)
    return () => window.clearTimeout(t)
    // une seule fois au lancement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  if (!ready) return <main className="band">Chargement…</main>

  if (AnimGallery && location.hash === '#/anims')
    return (
      <Suspense fallback={null}>
        <AnimGallery />
      </Suspense>
    )

  if (!state.profile)
    return (
      <>
        <header className="top">
          <div className="brand">
            <i aria-hidden="true" />
            Zéro Flemme
          </div>
        </header>
        <main>
          <Onboarding onDone={() => setFresh(true)} />
        </main>
        <UpdateBanner hidden={false} noTabs />
      </>
    )

  const L = lvl(totalXP(state))
  let screen: React.ReactNode
  if (fresh) screen = <Ready onStart={setPrep} onHome={() => go('home')} />
  else if (tab === 'tree') screen = <Tree />
  else if (tab === 'prog') screen = <Progress />
  else if (tab === 'me') screen = <Profile key={state.created + (demo ? '-demo' : '')} />
  else screen = <Home onStart={setPrep} />

  return (
    <>
      <header className="top">
        <div className="brand">
          <i aria-hidden="true" />
          Zéro Flemme
        </div>
        <button className="lvpill" onClick={() => go('prog')} aria-label={`Niveau ${L.L}, ${L.t}`}>
          <b>{L.L}</b>
          {L.t}
        </button>
        {!fresh && (
          <nav className="tabs" aria-label="Navigation">
            {TABS.map(([t, label, Icon]) => (
              <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => go(t)}>
                <Icon />
                {label}
              </button>
            ))}
          </nav>
        )}
      </header>
      {demo && (
        <div className="demo">
          <span>Démo avec des données d’exemple. Rien n’est enregistré.</span>
          <button className="btn sm" onClick={exitDemo}>
            Quitter la démo
          </button>
        </div>
      )}
      <main className={fresh ? '' : 'has-tabs'}>{screen}</main>
      {prep && !session && (
        <Prepare
          kind={prep}
          onGo={(k) => {
            setPrep(null)
            start(k)
          }}
          onClose={() => setPrep(null)}
        />
      )}
      {session && <Player initial={session} onClose={() => setSession(null)} />}
      <RewardOverlay />
      <UpdateBanner hidden={!!session || !!prep} />
    </>
  )
}
