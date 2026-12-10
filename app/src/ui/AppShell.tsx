import { useEffect, useState, type ReactNode } from 'react'

export type Route = 'wardrobe' | 'studio' | 'diary' | 'stylist' | 'radar' | 'board' | 'insights'

export const NAV: { route: Route; label: string; no: string; path: string; blurb: string }[] = [
  { route: 'wardrobe', label: 'Garderob', no: '01', path: '#/', blurb: 'Alla plagg du äger' },
  { route: 'studio', label: 'Studio', no: '02', path: '#/studio', blurb: 'Sparade looks' },
  { route: 'diary', label: 'Dagbok', no: '03', path: '#/dagbok', blurb: 'Vad du haft på dig' },
  { route: 'stylist', label: 'Stylisten', no: '04', path: '#/stylist', blurb: 'Förslag från dina plagg' },
  { route: 'radar', label: 'Radar', no: '05', path: '#/radar', blurb: 'Köpa, vänta eller skippa' },
  { route: 'board', label: 'Board', no: '06', path: '#/board', blurb: 'Inspiration och färger' },
  { route: 'insights', label: 'Insikter', no: '07', path: '#/insikter', blurb: 'Siffror och mönster' },
]
const MORE: Route[] = ['radar', 'board', 'insights']

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const [more, setMore] = useState(false)
  useEffect(() => setMore(false), [route])
  const tab = (r: Route) => NAV.find(n => n.route === r)!
  return (
    <div className="md:flex min-h-dvh">
      <aside className="hidden md:flex flex-col w-52 shrink-0 border-r border-kraft-dark/60 px-5 py-8 sticky top-0 h-dvh">
        <div className="font-display text-2xl leading-none italic">Arkivet</div>
        <div className="label text-muted mt-1">Personlig garderob</div>
        <nav className="mt-10 flex flex-col gap-1">
          {NAV.map(n => {
            const active = n.route === route
            return (
              <a key={n.route} href={n.path} aria-current={active ? 'page' : undefined}
                className="group flex items-baseline gap-3 py-2 border-b border-dotted border-kraft-dark/70 text-ink hover:text-stamp">
                <span className="label">{n.no}</span>
                <span className={`font-display text-lg ${active ? 'italic' : ''}`}>{n.label}</span>
                {active && <span className="ml-auto h-2 w-2 rounded-full bg-stamp" />}
              </a>
            )
          })}
        </nav>
        <a href="#/dagbok?ny=1" className="mt-8 group block border-[1.5px] border-ink px-3 py-3 hover:bg-ink hover:text-paper transition-colors">
          <span className="font-display italic text-lg leading-none">Logga dagens outfit</span>
          <span className="block label text-[9px] text-muted group-hover:text-paper/70 mt-1">Lär stylisten vad du gillar</span>
        </a>
        <div className="mt-auto label text-muted leading-relaxed">Vol. 01<br />Sparat lokalt<br />på den här enheten</div>
      </aside>
      <main className="flex-1 min-w-0 pb-28 md:pb-12">{children}</main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur border-t border-kraft-dark/70 pb-[env(safe-area-inset-bottom)]">
        <ul className="grid grid-cols-5 items-end [&>li]:min-w-0">
          {(['wardrobe', 'studio'] as Route[]).map(r => <Tab key={r} n={tab(r)} active={route === r} />)}
          <li className="flex justify-center">
            <a href="#/dagbok" aria-current={route === 'diary' ? 'page' : undefined} className="-mt-5 flex flex-col items-center">
              <span className={`h-14 w-14 rounded-full grid place-items-center border-[1.5px] shadow-[0_6px_14px_-6px_rgb(40_40_30/.5)] transition-colors ${route === 'diary' ? 'bg-stamp border-stamp text-paper' : 'bg-ink border-ink text-paper'}`}>
                <span className="font-display italic text-[17px] leading-none">Idag</span>
              </span>
              <span className="label text-[9px] mt-1 mb-2 text-ink-soft">Dagbok</span>
            </a>
          </li>
          <Tab n={tab('stylist')} active={route === 'stylist'} />
          <li>
            <button onClick={() => setMore(true)} aria-expanded={more} className="w-full flex flex-col items-center py-2.5 text-ink">
              <span className="label text-[9px]">··</span>
              <span className={`font-display text-[13px] min-[370px]:text-[15px] ${MORE.includes(route) ? 'italic' : ''}`}>{MORE.includes(route) ? tab(route).label : 'Mer'}</span>
              <span className={`mt-0.5 h-1 w-1 rounded-full ${MORE.includes(route) ? 'bg-stamp' : 'bg-transparent'}`} />
            </button>
          </li>
        </ul>
      </nav>

      {more && (
        <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Fler avdelningar">
          <div className="absolute inset-0 bg-ink/40 fade-enter" onClick={() => setMore(false)} />
          <div className="sheet-enter absolute bottom-0 inset-x-0 bg-paper rounded-t-2xl px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
            <div className="mx-auto h-1 w-10 rounded-full bg-kraft-dark mb-4" />
            <ul className="divide-y divide-dotted divide-kraft-dark">
              {MORE.map(r => { const n = tab(r); return (
                <li key={r}>
                  <a href={n.path} className="flex items-baseline gap-4 py-4">
                    <span className="label text-muted">{n.no}</span>
                    <span className={`font-display text-3xl ${route === r ? 'italic text-stamp' : ''}`}>{n.label}</span>
                    <span className="ml-auto text-sm text-ink-soft text-right">{n.blurb}</span>
                  </a>
                </li>
              ) })}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

function Tab({ n, active }: { n: (typeof NAV)[number]; active: boolean }) {
  return (
    <li>
      <a href={n.path} aria-current={active ? 'page' : undefined} className="flex flex-col items-center py-2.5 text-ink">
        <span className="label text-[9px]">{n.no}</span>
        <span className={`font-display text-[13px] min-[370px]:text-[15px] ${active ? 'italic' : ''}`}>{n.label}</span>
        <span className={`mt-0.5 h-1 w-1 rounded-full ${active ? 'bg-stamp' : 'bg-transparent'}`} />
      </a>
    </li>
  )
}
