import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { backupState, loadState, persistStorage, saveState } from '../db/db'
import type { Rewards } from '../logic/actions'
import { dkey } from '../logic/dates'
import { makeDemo } from '../logic/demo'
import { ensureDaily } from '../logic/quests'
import { blank, type State } from '../logic/state'

export type Celebration = { kind: 'level'; L: number; t: string } | { kind: 'badge'; id: string }

interface StoreValue {
  state: State
  ready: boolean
  demo: boolean
  /** erreur d'enregistrement (stockage plein, navigation privée…) */
  saveError: boolean
  update: (fn: (s: State) => State) => void
  /** applique une action qui renvoie aussi un résultat (récompenses…) */
  apply: <R>(fn: (s: State) => { state: State; result: R }) => R
  /** remplace tout (import) après une copie de secours */
  replace: (s: State) => Promise<void>
  startDemo: () => void
  exitDemo: () => void
  /** file d'animations de récompense */
  celebrations: Celebration[]
  celebrate: (r: Pick<Rewards, 'levelUp' | 'after' | 'badges'> | null) => void
  dismissCelebration: () => void
}

const Ctx = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => blank())
  const [ready, setReady] = useState(false)
  const [demo, setDemo] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [celebrations, setCelebrations] = useState<Celebration[]>([])
  const real = useRef<State | null>(null)
  const demoRef = useRef(false)
  const loaded = useRef(false)

  // chargement
  useEffect(() => {
    let alive = true
    loadState()
      .catch(() => null)
      .then((s) => {
        if (!alive) return
        setState(ensureDaily(s ?? blank()))
        loaded.current = true
        setReady(true)
        void persistStorage()
      })
    return () => {
      alive = false
    }
  }, [])

  // enregistrement à chaque changement (sauf en démo)
  useEffect(() => {
    if (!loaded.current || demoRef.current) return
    saveState(state).then(
      () => setSaveError(false),
      () => setSaveError(true),
    )
  }, [state])

  // nouveau jour : nouvelle quête / nouveau défi
  useEffect(() => {
    let day = dkey(new Date())
    const check = () => {
      const k = dkey(new Date())
      if (k !== day || document.visibilityState === 'visible') {
        day = k
        setState((s) => ensureDaily(s))
      }
    }
    const id = window.setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  const update = useCallback((fn: (s: State) => State) => setState((s) => ensureDaily(fn(s))), [])

  // version « avec résultat » : calcule tout de suite sur l'état courant
  const current = useRef(state)
  useEffect(() => {
    current.current = state
  }, [state])
  const apply = useCallback(<R,>(fn: (s: State) => { state: State; result: R }): R => {
    const out = fn(current.current)
    const next = ensureDaily(out.state)
    current.current = next
    setState(next)
    return out.result
  }, [])

  const replace = useCallback(async (s: State) => {
    try {
      const cur = demoRef.current ? real.current : null
      await backupState(cur ?? (await loadState()) ?? blank())
    } catch {
      // pas de copie de secours possible : on continue quand même
    }
    demoRef.current = false
    setDemo(false)
    real.current = null
    setState(ensureDaily(s))
  }, [])

  const startDemo = useCallback(() => {
    setState((s) => {
      real.current = s
      return makeDemo()
    })
    demoRef.current = true
    setDemo(true)
  }, [])

  const exitDemo = useCallback(() => {
    const r = real.current
    real.current = null
    setState(r ?? blank())
    // on réactive l'enregistrement après le rendu (l'état réel est déjà en base)
    setTimeout(() => {
      demoRef.current = false
    }, 0)
    setDemo(false)
  }, [])

  const celebrate = useCallback((r: Pick<Rewards, 'levelUp' | 'after' | 'badges'> | null) => {
    if (!r) return
    const items: Celebration[] = []
    if (r.levelUp) items.push({ kind: 'level', L: r.after.L, t: r.after.t })
    for (const id of r.badges) items.push({ kind: 'badge', id })
    if (items.length) setCelebrations((c) => [...c, ...items])
  }, [])

  const dismissCelebration = useCallback(() => setCelebrations((c) => c.slice(1)), [])

  const value = useMemo<StoreValue>(
    () => ({
      state,
      ready,
      demo,
      saveError,
      update,
      apply,
      replace,
      startDemo,
      exitDemo,
      celebrations,
      celebrate,
      dismissCelebration,
    }),
    [
      state,
      ready,
      demo,
      saveError,
      update,
      apply,
      replace,
      startDemo,
      exitDemo,
      celebrations,
      celebrate,
      dismissCelebration,
    ],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore hors du StoreProvider')
  return v
}
