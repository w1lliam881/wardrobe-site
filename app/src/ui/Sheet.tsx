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
      <div className="absolute inset-0 bg-[var(--scrim)] fade-enter" onClick={onClose} />
      <div className={`sheet-enter relative w-full ${wide ? 'md:max-w-4xl' : 'md:max-w-xl'} max-h-[94dvh] overflow-y-auto bg-paper rounded-t-[28px] md:rounded-[28px] shadow-2xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 md:px-6 py-3 bg-paper/95 backdrop-blur">
          <span className="font-display font-bold text-[17px]">{title}</span>
          <button onClick={onClose} className="rounded-full bg-kraft px-4 py-1.5 text-[14px] font-semibold hover:bg-kraft-dark/60" aria-label="Stäng">Stäng</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
