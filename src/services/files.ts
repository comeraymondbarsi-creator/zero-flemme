// Fichiers : téléchargement, partage, lecture, presse-papiers.

export function downloadText(filename: string, text: string, mime = 'application/json') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Sur téléphone, propose la feuille de partage (pratique pour un .ics) ; sinon télécharge. */
export async function shareOrDownload(
  filename: string,
  text: string,
  mime: string,
): Promise<'shared' | 'downloaded'> {
  try {
    const file = new File([text], filename, { type: mime })
    const coarse = window.matchMedia?.('(pointer: coarse)').matches
    if (coarse && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: filename })
      return 'shared'
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return 'shared'
  }
  downloadText(filename, text, mime)
  return 'downloaded'
}

export const readFile = (f: File) =>
  new Promise<string>((ok, ko) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result ?? ''))
    r.onerror = () => ko(r.error)
    r.readAsText(f)
  })

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export async function pasteText(): Promise<string | null> {
  try {
    return await navigator.clipboard.readText()
  } catch {
    return null
  }
}
