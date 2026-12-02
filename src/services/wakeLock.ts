// Garde l'écran allumé pendant la séance (Wake Lock API), et le redemande au retour dans l'appli.

let sentinel: WakeLockSentinel | null = null
let wanted = false
let listening = false

async function request() {
  try {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return
    sentinel = await navigator.wakeLock.request('screen')
    sentinel.addEventListener('release', () => {
      sentinel = null
    })
  } catch {
    sentinel = null
  }
}

export async function keepAwake(on: boolean) {
  wanted = on
  if (!listening) {
    listening = true
    document.addEventListener('visibilitychange', () => {
      if (wanted && !sentinel && document.visibilityState === 'visible') void request()
    })
  }
  if (on) {
    if (!sentinel) await request()
  } else if (sentinel) {
    try {
      await sentinel.release()
    } catch {
      // rien
    }
    sentinel = null
  }
}
