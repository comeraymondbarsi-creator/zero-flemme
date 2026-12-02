import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useBackClose } from './hooks'

interface Props {
  onClose: () => void
  label: string
  children: ReactNode
}

/** Fenêtre par-dessus l'écran (en bas sur téléphone, pour le pouce). */
export function Modal({ onClose, label, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  useBackClose(true, onClose)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const first = box.current?.querySelector<HTMLElement>('button, input, textarea, [tabindex]')
    first?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      prev?.focus?.({ preventScroll: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return createPortal(
    <div
      className="modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="mbox" role="dialog" aria-modal="true" aria-label={label} ref={box}>
        {children}
      </div>
    </div>,
    document.body,
  )
}
