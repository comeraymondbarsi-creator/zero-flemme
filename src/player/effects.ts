import type { Effect } from '../logic/player'
import type { State } from '../logic/state'
import { beep, vibrate } from '../services/audio'
import { hush, say } from '../services/voice'

/** Exécute les effets demandés par la machine de séance (voix, bips, vibrations). */
export function runEffects(fx: Effect[], s: Pick<State, 'voice' | 'sound'>) {
  for (const e of fx) {
    if (e.t === 'say') {
      if (s.voice) say(e.text)
    } else if (e.t === 'beep') {
      if (s.sound) {
        beep(e.f, e.d)
        vibrate(e.d > 0.2 ? 220 : 60)
      }
    } else if (e.t === 'hush') hush()
  }
}
