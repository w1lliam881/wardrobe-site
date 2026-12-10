import type { ReactNode } from 'react'

export type Route = 'wardrobe' | 'studio' | 'stylist'

const NAV: { key: string; label: string; no: string; route?: Route }[] = [
  { key: 'wardrobe', label: 'Garderob', no: '01', route: 'wardrobe' },
  { key: 'studio', label: 'Studio', no: '02', route: 'studio' },
  { key: 'stylist', label: 'Stylisten', no: '03', route: 'stylist' },
  { key: 'radar', label: 'Radar', no: '04' },
  { key: 'board', label: 'Board', no: '05' },
  { key: 'insights', label: 'Insikter', no: '06' },
]

const href = (r: Route) => (r === 'wardrobe' ? '#/' : `#/${r}`)

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  return (
    <div className="md:flex min-h-dvh">
      <aside className="hidden md:flex flex-col w-52 shrink-0 border-r border-kraft-dark/60 px-5 py-8 sticky top-0 h-dvh">
        <div className="font-display text-2xl leading-none italic">Arkivet</div>
        <div className="label text-muted mt-1">Personlig garderob</div>
        <nav className="mt-10 flex flex-col gap-1">
          {NAV.map(n => {
            const active = n.route === route
            const Tag = n.route ? 'a' : 'span'
            return (
              <Tag key={n.key} href={n.route ? href(n.route) : undefined} aria-current={active ? 'page' : undefined}
                className={`group flex items-baseline gap-3 py-2 border-b border-dotted border-kraft-dark/70 ${n.route ? 'text-ink hover:text-stamp' : 'text-muted/70 cursor-not-allowed'}`}>
                <span className="label">{n.no}</span>
                <span className={`font-display text-lg ${active ? 'italic' : ''}`}>{n.label}</span>
                {!n.route && <span className="label ml-auto text-[9px]">snart</span>}
                {active && <span className="ml-auto h-2 w-2 rounded-full bg-stamp" />}
              </Tag>
            )
          })}
        </nav>
        <div className="mt-auto label text-muted leading-relaxed">Vol. 01<br />Sparat lokalt<br />på den här enheten</div>
      </aside>
      <main className="flex-1 min-w-0 pb-28 md:pb-12">{children}</main>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur border-t border-kraft-dark/70 pb-[env(safe-area-inset-bottom)]">
        <ul className="grid grid-cols-5">
          {[NAV[0], NAV[1], NAV[2], NAV[3], { key: 'more', label: 'Mer', no: '··' }].map(n => {
            const r = 'route' in n ? n.route : undefined
            const active = r === route
            const inner = (<>
              <span className="label text-[9px]">{n.no}</span>
              <span className={`font-display text-[15px] ${active ? 'italic' : ''}`}>{n.label}</span>
              <span className={`mt-0.5 h-1 w-1 rounded-full ${active ? 'bg-stamp' : 'bg-transparent'}`} />
            </>)
            return (
              <li key={n.key}>
                {r ? <a href={href(r)} className="flex flex-col items-center py-2.5 text-ink">{inner}</a>
                  : <span className="flex flex-col items-center py-2.5 text-muted/60">{inner}</span>}
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
