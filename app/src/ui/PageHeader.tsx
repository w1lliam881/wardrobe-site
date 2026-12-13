import type { ReactNode } from 'react'

/** Shared masthead: the page name in heavy slab, a stitched patch, a line of chain stitch, and a short intro. */
export function PageHeader({ title, right, stamp, intro, children }: { title: string; right?: ReactNode; stamp?: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="pt-[max(env(safe-area-inset-top),1.5rem)] md:pt-12 pb-7">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="font-display text-[clamp(2.9rem,11vw,6.2rem)] leading-[.92]">{title}</h1>
        {stamp && <span className="stamp text-[12.5px] whitespace-nowrap self-center md:mt-3">{stamp}</span>}
      </div>
      <div className="chainstitch mt-4 md:mt-5 max-w-[22rem]" aria-hidden="true" />
      {(intro || right) && (
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          {intro && <p className="max-w-[56ch] text-[16.5px] md:text-[17.5px] leading-relaxed text-ink-soft">{intro}</p>}
          {right && <p className="text-[13.5px] font-semibold text-muted tabular-nums">{right}</p>}
        </div>
      )}
      {children}
    </header>
  )
}
