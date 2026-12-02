import { useEffect } from 'react'
import { beep } from '../services/audio'

/**
 * Métronome de tempo : bip grave = on descend, bip aigu = on remonte.
 * `tempo` = [secondes pour descendre, secondes pour remonter].
 */
export function useMetronome(
  active: boolean,
  tempo: [number, number] | undefined,
  restartKey: unknown,
) {
  useEffect(() => {
    if (!active || !tempo) return
    const [down, up] = tempo
    let timer = 0
    let alive = true
    const cycle = () => {
      if (!alive) return
      beep(440, 0.09, 0.3)
      timer = window.setTimeout(() => {
        if (!alive) return
        beep(990, 0.09, 0.3)
        timer = window.setTimeout(cycle, up * 1000)
      }, down * 1000)
    }
    cycle()
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [active, tempo, restartKey])
}
