// Coach vocal en français avec la synthèse vocale du téléphone (Web Speech API).

let voice: SpeechSynthesisVoice | null = null

const synth = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

function pick() {
  const ss = synth()
  if (!ss) return
  const all = ss.getVoices()
  voice =
    all.find((v) => v.lang === 'fr-FR' && v.localService) ??
    all.find((v) => v.lang === 'fr-FR') ??
    all.find((v) => v.lang.toLowerCase().startsWith('fr')) ??
    null
}

export function initVoice() {
  const ss = synth()
  if (!ss) return
  pick()
  ss.addEventListener?.('voiceschanged', pick)
}

export const voiceSupported = () => !!synth()

export function say(text: string) {
  const ss = synth()
  if (!ss || !text) return
  try {
    ss.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'fr-FR'
    if (voice) u.voice = voice
    u.rate = 1.05
    ss.speak(u)
  } catch {
    // rien
  }
}

export function hush() {
  try {
    synth()?.cancel()
  } catch {
    // rien
  }
}
