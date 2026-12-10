import type { ReactNode } from 'react'

const NAV = [
  { key: 'wardrobe', label: 'Garderob', no: '01', ready: true },
  { key: 'studio', label: 'Studio', no: '02' },
  { key: 'stylist', label: 'Stylisten', no: '03' },
  { key: 'radar', label: 'Radar', no: '04' },
  { key: 'board', label: 'Board', no: '05' },
  { key: 'insights', label: 'Insikter', no: '06' },
]

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="md:flex min-h-dvh">
      <aside className="hidden md:flex flex-col w-52 shrink-0 border-r border-kraft-dark/60 px-5 py-8 sticky top-0 h-dvh">
        <div className="font-display text-2xl leading-none italic">Arkivet</div>
        <div className="label text-muted mt-1">Personlig garderob</div>
        <nav className="mt-10 flex flex-col gap-1">
          {NAV.map(n => (
            <a key={n.key} aria-current={n.ready ? 'page' : undefined} aria-disabled={!n.ready}
              className={`group flex items-baseline gap-3 py-2 border-b border-dotted border-kraft-dark/70 ${n.ready ? 'text-ink' : 'text-muted/70 cursor-not-allowed'}`}>
              <span className="label">{n.no}</span>
              <span className={`font-display text-lg ${n.ready ? 'italic' : ''}`}>{n.label}</span>
              {!n.ready && <span className="label ml-auto text-[9px]">snart</span>}
              {n.ready && <span className="ml-auto h-2 w-2 rounded-full bg-stamp" />}
            </a>
          ))}
        </nav>
        <div className="mt-auto label text-muted leading-relaxed">Vol. 01<br />Sparat lokalt<br />på den här enheten</div>
      </aside>
      <main className="flex-1 min-w-0 pb-28 md:pb-12">{children}</main>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur border-t border-kraft-dark/70 pb-[env(safe-area-inset-bottom)]">
        <ul className="grid grid-cols-5">
          {[NAV[0], NAV[1], NAV[2], NAV[3], { key: 'more', label: 'Mer', no: '··' }].map(n => {
            const ready = 'ready' in n && n.ready
            return (
              <li key={n.key} className={`flex flex-col items-center py-2.5 ${ready ? 'text-ink' : 'text-muted/60'}`}>
                <span className="label text-[9px]">{n.no}</span>
                <span className={`font-display text-[15px] ${ready ? 'italic' : ''}`}>{n.label}</span>
                {ready && <span className="mt-0.5 h-1 w-1 rounded-full bg-stamp" />}
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
