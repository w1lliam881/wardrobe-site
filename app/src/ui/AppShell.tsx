import { useEffect, useState, type ReactNode } from 'react'
import { useTheme } from '../lib/theme'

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
      <aside className="hidden md:flex flex-col w-60 shrink-0 px-5 py-9 sticky top-0 h-dvh">
        <a href="#/" className="px-3 block">
          <span className="block font-display font-extrabold text-[30px] leading-none tracking-[-.02em]">Arkivet</span>
          <span className="block mt-1.5 text-[13px] text-muted">Garderob, dagbok och stil</span>
        </a>
        <nav className="mt-9 flex flex-col gap-0.5" aria-label="Avdelningar">
          {NAV.map(n => {
            const active = n.route === route
            return (
              <a key={n.route} href={n.path} aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-[15.5px] transition-colors ${active ? 'bg-kraft text-ink font-semibold' : 'text-ink-soft hover:bg-kraft/60 hover:text-ink'}`}>
                <span>{n.label}</span>
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brass" />}
              </a>
            )
          })}
        </nav>
        <a href="#/dagbok?ny=1" className="mt-7 block rounded-3xl bg-brass text-paper px-5 py-4 hover:brightness-105 transition">
          <span className="block font-display font-bold text-[19px] leading-tight">Logga dagens outfit</span>
          <span className="block text-[13px] opacity-80 mt-1">Lär stylisten vad du gillar</span>
        </a>
        <div className="mt-auto px-1">
          <ThemeSwitch />
          <p className="mt-3 px-2 text-[12.5px] text-muted leading-snug">Sparat lokalt på den här enheten.</p>
        </div>
      </aside>
      <main className="flex-1 min-w-0 pb-32 md:pb-14">{children}</main>

      <nav aria-label="Avdelningar" className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),.75rem)] pointer-events-none">
        <ul className="pointer-events-auto grid grid-cols-5 items-center rounded-[28px] bg-card/95 backdrop-blur shadow-[var(--lift)] border border-kraft-dark/40 [&>li]:min-w-0">
          {(['wardrobe', 'studio'] as Route[]).map(r => <Tab key={r} n={tab(r)} active={route === r} />)}
          <li className="flex justify-center">
            <a href="#/dagbok" aria-current={route === 'diary' ? 'page' : undefined} aria-label="Dagbok – logga idag"
              className={`-my-3 h-[60px] w-[60px] rounded-full grid place-items-center ring-4 ring-paper transition-colors ${route === 'diary' ? 'bg-ink text-paper' : 'bg-brass text-paper'}`}>
              <span className="font-display font-bold text-[16px] leading-none">Idag</span>
            </a>
          </li>
          <Tab n={tab('stylist')} active={route === 'stylist'} />
          <li>
            <button onClick={() => setMore(true)} aria-expanded={more} className="w-full flex flex-col items-center py-3 text-ink">
              <span className={`text-[13px] min-[370px]:text-[14px] ${MORE.includes(route) ? 'font-bold text-ink' : 'font-medium text-ink-soft'}`}>{MORE.includes(route) ? tab(route).label : 'Mer'}</span>
              <span className={`mt-1 h-1 w-1 rounded-full ${MORE.includes(route) ? 'bg-brass' : 'bg-transparent'}`} />
            </button>
          </li>
        </ul>
      </nav>

      {more && (
        <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Fler avdelningar">
          <div className="absolute inset-0 bg-[var(--scrim)] fade-enter" onClick={() => setMore(false)} />
          <div className="sheet-enter absolute bottom-0 inset-x-0 bg-paper rounded-t-[28px] px-5 pt-3 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
            <div className="mx-auto h-1 w-10 rounded-full bg-kraft-dark mb-3" />
            <ul className="flex flex-col gap-1">
              {MORE.map(r => { const n = tab(r); return (
                <li key={r}>
                  <a href={n.path} className={`flex items-center gap-4 rounded-2xl px-4 py-3.5 ${route === r ? 'bg-kraft' : 'active:bg-kraft/60'}`}>
                    <span className="font-display font-bold text-[24px]">{n.label}</span>
                    <span className="ml-auto text-[14px] text-muted text-right">{n.blurb}</span>
                  </a>
                </li>
              ) })}
            </ul>
            <div className="mt-4 pt-4 border-t border-kraft-dark/50"><ThemeSwitch /></div>
          </div>
        </div>
      )}
    </div>
  )
}

/** Two-way pill: dark or light. */
export function ThemeSwitch() {
  const [theme, toggle] = useTheme()
  return (
    <div role="radiogroup" aria-label="Tema" className="grid grid-cols-2 rounded-full bg-kraft p-1 text-[14px] font-semibold">
      {(['dark', 'light'] as const).map(t => (
        <button key={t} role="radio" aria-checked={theme === t} onClick={() => theme !== t && toggle()}
          className={`rounded-full py-2 transition-colors ${theme === t ? 'bg-card text-ink shadow-[var(--lift)]' : 'text-muted hover:text-ink'}`}>
          {t === 'dark' ? 'Mörkt' : 'Ljust'}
        </button>
      ))}
    </div>
  )
}

function Tab({ n, active }: { n: (typeof NAV)[number]; active: boolean }) {
  return (
    <li>
      <a href={n.path} aria-current={active ? 'page' : undefined} className="flex flex-col items-center py-3">
        <span className={`text-[13px] min-[370px]:text-[14px] ${active ? 'font-bold text-ink' : 'font-medium text-ink-soft'}`}>{n.label}</span>
        <span className={`mt-1 h-1 w-1 rounded-full ${active ? 'bg-brass' : 'bg-transparent'}`} />
      </a>
    </li>
  )
}
