import type { ReactNode } from 'react'

/** Shared masthead: department line, big Fraunces title, intro under a heavy rule. */
export function PageHeader({ dept, right, title, accent, stamp, intro }: { dept: string; right?: ReactNode; title: string; accent: string; stamp?: string; intro: ReactNode }) {
  return (
    <header className="pt-[max(env(safe-area-inset-top),1.25rem)] md:pt-10 pb-6">
      <div className="flex justify-between label text-muted"><span>Arkivet · Avd. {dept}</span>{right && <span>{right}</span>}</div>
      <div className="mt-5 md:mt-8 flex flex-wrap items-end gap-x-4 gap-y-2 md:gap-8">
        <h1 className="font-display text-[clamp(3.2rem,12vw,8.5rem)] leading-[.82] tracking-[-0.035em]">
          {title}<span className="italic font-light text-stamp">{accent}</span>
        </h1>
        {stamp && <span className="stamp text-[11px] md:text-sm rotate-[6deg] mb-2 md:mb-5 px-2 py-1 whitespace-nowrap">{stamp}</span>}
      </div>
      <div className="mt-5 border-t-2 border-ink pt-3 max-w-2xl font-display italic text-lg text-ink-soft leading-snug">{intro}</div>
    </header>
  )
}
