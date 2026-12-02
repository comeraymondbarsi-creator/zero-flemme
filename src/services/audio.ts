// Bips (Web Audio) et vibrations. Tout est protégé : si le téléphone ne sait pas faire, on ignore.

type AC = typeof AudioContext
let ctx: AudioContext | null = null

/** À appeler dans un clic (iOS ne joue du son qu'après un geste). */
export function unlockAudio() {
  try {
    const C: AC | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext
    if (!C) return
    ctx ??= new C()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

export function beep(freq: number, dur: number, vol = 0.35) {
  if (!ctx) return
  try {
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g)
    g.connect(ctx.destination)
    o.start(t)
    o.stop(t + dur + 0.05)
  } catch {
    // rien
  }
}

export function vibrate(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // rien
  }
}
