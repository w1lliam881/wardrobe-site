import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const root = document.getElementById('root')
    root?.setAttribute('inert', '')
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; root?.removeAttribute('inert') }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/45 fade-enter" onClick={onClose} />
      <div className={`sheet-enter relative w-full ${wide ? 'md:max-w-4xl' : 'md:max-w-xl'} max-h-[94dvh] overflow-y-auto bg-paper rounded-t-2xl md:rounded-sm shadow-2xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3 bg-paper/95 backdrop-blur border-b border-kraft-dark/50">
          <span className="label text-muted">{title}</span>
          <button onClick={onClose} className="label px-2 py-1 hover:text-stamp" aria-label="Stäng">Stäng ✕</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
