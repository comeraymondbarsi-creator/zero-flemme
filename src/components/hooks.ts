import { useEffect, useRef, useState } from 'react'

/** L'utilisateur a demandé moins d'animations dans les réglages du téléphone. */
export function useReducedMotion() {
  const q = '(prefers-reduced-motion: reduce)'
  const [r, setR] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches,
  )
  useEffect(() => {
    const m = window.matchMedia?.(q)
    if (!m) return
    const on = () => setR(m.matches)
    m.addEventListener?.('change', on)
    return () => m.removeEventListener?.('change', on)
  }, [])
  return r
}

// ---------- bouton « retour » d'Android (ou geste) : ferme la fenêtre du dessus au lieu de quitter

type BackEntry = { cb: () => void }
const stack: BackEntry[] = []
let ignore = 0
let listening = false

function onPop() {
  if (ignore > 0) {
    ignore--
    return
  }
  stack.pop()?.cb()
}

/** Ajoute une entrée d'historique ; renvoie la fonction à appeler si on ferme autrement. */
function pushBack(cb: () => void) {
  if (!listening) {
    listening = true
    window.addEventListener('popstate', onPop)
  }
  const e: BackEntry = { cb }
  stack.push(e)
  history.pushState({ zf: stack.length }, '')
  return () => {
    const i = stack.indexOf(e)
    if (i < 0) return
    stack.splice(i, 1)
    ignore++
    history.back()
  }
}

/**
 * Tant que `open` est vrai, le bouton retour appelle `onBack` au lieu de quitter l'écran.
 * Avec `stay`, on reste ouvert (ex. la séance demande « Arrêter ? »).
 */
export function useBackClose(open: boolean, onBack: () => void, stay = false) {
  const cb = useRef(onBack)
  useEffect(() => {
    cb.current = onBack
  })
  useEffect(() => {
    if (!open) return
    let release: (() => void) | null = null
    const register = (): (() => void) =>
      pushBack(() => {
        release = stay ? register() : null
        cb.current()
      })
    const t = window.setTimeout(() => {
      release = register()
    }, 0)
    return () => {
      window.clearTimeout(t)
      release?.()
    }
  }, [open, stay])
}

/** Re-rendu régulier (pour les minuteurs). */
export function useNow(ms: number, active = true) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(id)
  }, [ms, active])
  return now
}
