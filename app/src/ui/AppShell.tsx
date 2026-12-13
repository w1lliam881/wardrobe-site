import { useEffect, useState, type ReactNode } from 'react'
import { useTheme } from '../lib/theme'

export type Route = 'wardrobe' | 'studio' | 'finds' | 'stylist' | 'radar' | 'board' | 'insights'

export const NAV: { route: Route; label: string; no: string; path: string; blurb: string }[] = [
  { route: 'wardrobe', label: 'Garderob', no: '01', path: '#/', blurb: 'Alla plagg du äger' },
  { route: 'studio', label: 'Looks', no: '02', path: '#/studio', blurb: 'Dina outfits och bilder' },
  { route: 'finds', label: 'Fynd', no: '03', path: '#/fynd', blurb: 'Hitta plagg på Vinted' },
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
      <aside className="hidden md:flex flex-col w-56 shrink-0 px-7 py-10 sticky top-0 h-dvh border-r border-kraft-dark/60">
        <a href="#/" className="block">
          <span className="block font-display text-[26px] leading-none tracking-[-.04em]">Arkivet</span>
          <span className="block mt-1.5 text-[13px] text-muted">Garderob och stil</span>
        </a>
        <nav className="mt-10 flex flex-col gap-0.5" aria-label="Avdelningar">
          {NAV.map(n => {
            const active = n.route === route
            return (
              <a key={n.route} href={n.path} aria-current={active ? 'page' : undefined}
                className={`py-1.5 text-[15.5px] transition-colors ${active ? 'text-ink font-medium underline underline-offset-[6px] decoration-1' : 'text-ink-soft hover:text-ink'}`}>
                {n.label}
              </a>
            )
          })}
        </nav>
        <a href="#/fynd" className="mt-9 block rounded-xl border border-kraft-dark px-4 py-3.5 hover:border-ink transition-colors">
          <span className="block font-medium text-[15px] leading-tight">Hitta på Vinted</span>
          <span className="block text-[13px] text-muted mt-0.5">Sökningar efter din stil</span>
        </a>
        <div className="mt-auto">
          <ThemeSwitch />
          <p className="mt-3 text-[12.5px] text-muted leading-snug">Sparat lokalt på den här enheten.</p>
        </div>
      </aside>
      <main className="flex-1 min-w-0 pb-28 md:pb-16">{children}</main>

      <nav aria-label="Avdelningar" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur border-t border-kraft-dark/70 pb-[env(safe-area-inset-bottom)]">
        <ul className="grid grid-cols-5 [&>li]:min-w-0">
          {(['wardrobe', 'studio', 'finds', 'stylist'] as Route[]).map(r => <Tab key={r} n={tab(r)} active={route === r} />)}
          <li>
            <button onClick={() => setMore(true)} aria-expanded={more} className="w-full flex flex-col items-center pt-3 pb-2.5">
              <span className={`text-[13px] min-[370px]:text-[14px] ${MORE.includes(route) ? 'font-semibold text-ink' : 'text-ink-soft'}`}>{MORE.includes(route) ? tab(route).label : 'Mer'}</span>
              <span className={`mt-1.5 h-[2px] w-5 rounded-full ${MORE.includes(route) ? 'bg-ink' : 'bg-transparent'}`} />
            </button>
          </li>
        </ul>
      </nav>

      {more && (
        <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Fler avdelningar">
          <div className="absolute inset-0 bg-[var(--scrim)] fade-enter" onClick={() => setMore(false)} />
          <div className="sheet-enter absolute bottom-0 inset-x-0 bg-paper rounded-t-2xl px-5 pt-3 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
            <div className="mx-auto h-1 w-10 rounded-full bg-kraft-dark mb-2" />
            <ul className="divide-y divide-kraft-dark/60">
              {MORE.map(r => { const n = tab(r); return (
                <li key={r}>
                  <a href={n.path} className="flex items-baseline gap-4 py-4">
                    <span className={`font-display text-[24px] ${route === r ? 'underline underline-offset-[6px] decoration-1' : ''}`}>{n.label}</span>
                    <span className="ml-auto text-[14px] text-muted text-right">{n.blurb}</span>
                  </a>
                </li>
              ) })}
            </ul>
            <div className="mt-3 pt-4 border-t border-kraft-dark/60"><ThemeSwitch /></div>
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
    <div role="radiogroup" aria-label="Tema" className="grid grid-cols-2 rounded-full border border-kraft-dark p-1 text-[14px]">
      {(['dark', 'light'] as const).map(t => (
        <button key={t} role="radio" aria-checked={theme === t} onClick={() => theme !== t && toggle()}
          className={`rounded-full py-1.5 transition-colors ${theme === t ? 'bg-ink text-paper font-medium' : 'text-muted hover:text-ink'}`}>
          {t === 'dark' ? 'Mörkt' : 'Ljust'}
        </button>
      ))}
    </div>
  )
}

function Tab({ n, active }: { n: (typeof NAV)[number]; active: boolean }) {
  return (
    <li>
      <a href={n.path} aria-current={active ? 'page' : undefined} className="flex flex-col items-center pt-3 pb-2.5">
        <span className={`text-[13px] min-[370px]:text-[14px] ${active ? 'font-semibold text-ink' : 'text-ink-soft'}`}>{n.label}</span>
        <span className={`mt-1.5 h-[2px] w-5 rounded-full ${active ? 'bg-ink' : 'bg-transparent'}`} />
      </a>
    </li>
  )
}
