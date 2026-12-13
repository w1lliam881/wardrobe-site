import type { ReactNode } from 'react'

/** Shared page top: a plain, confident title, an optional count tag, and one line of intro. */
export function PageHeader({ title, right, stamp, intro, children }: { title: string; right?: ReactNode; stamp?: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="pt-[max(env(safe-area-inset-top),1.75rem)] md:pt-14 pb-8">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="font-display text-[clamp(2.4rem,8vw,4.25rem)] leading-[1.02]">{title}</h1>
        {stamp && <span className="text-[14px] text-muted tabular-nums">{stamp}</span>}
      </div>
      {(intro || right) && (
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          {intro && <p className="max-w-[58ch] text-[16px] leading-relaxed text-ink-soft">{intro}</p>}
          {right && <p className="text-[13.5px] text-muted tabular-nums">{right}</p>}
        </div>
      )}
      {children}
    </header>
  )
}
