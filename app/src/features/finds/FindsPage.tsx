import { useMemo, useState } from 'react'
import { useItems, usePins, useRadar, useSetting } from '../../db/repo'
import { budgetState } from '../../lib/budget'
import { searchFromWish, suggestSearches, type Search } from '../../lib/finds'
import { formatSEK, localDate } from '../../lib/format'
import { PageHeader } from '../../ui/PageHeader'

const EXAMPLES = ['brun mockajacka, max 900 kr', 'Nudie Grim Tim W32', 'vintage workwear skjorta', 'chelsea boots i mocka']

export function FindsPage() {
  const items = (useItems() ?? []).filter(i => i.deletedAt === null)
  const pins = usePins()
  const radar = useRadar()
  const budgetSetting = useSetting('monthlyBudget')
  const budget = budgetState(budgetSetting ? Number(budgetSetting) : null, items, localDate())
  const knownBrands = useMemo(() => [...new Set(items.map(i => i.brand).filter(Boolean))], [items])
  const [wish, setWish] = useState('')
  const [asked, setAsked] = useState<Search | null>(null)
  const suggestions = useMemo(() => suggestSearches({ items, pins, radar, budgetLeft: budget?.left ?? null }), [items, pins, radar, budget?.left])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setAsked(searchFromWish(wish, items, knownBrands))
  }

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1200px]">
      <PageHeader title="Fynd"
        intro="Sökningar på Vinted byggda på det du äger, ditt board och det du spanar på – i din storlek och inom budgeten. Hittar du något, klistra in länken på Radar så får du en bedömning." />

      <form onSubmit={submit} className="rounded-xl bg-card p-5 md:p-7 shadow-[var(--lift)]">
        <label htmlFor="wish" className="font-display text-[22px] md:text-[26px] leading-tight block">Vad letar du efter?</label>
        <p className="mt-1 text-[14.5px] text-muted">Skriv som du skulle säga det. Pris och storlek plockas ut, annars används din vanliga storlek.</p>
        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          <input id="wish" value={wish} onChange={e => setWish(e.target.value)} autoComplete="off" placeholder="t.ex. brun mockajacka till våren, max 800 kr"
            className="flex-1 min-w-0 rounded-full bg-paper px-5 py-3 text-[16px] outline-none focus:ring-2 focus:ring-ink placeholder:text-muted/80" />
          <button className="rounded-full px-7 py-3 text-[15px] font-medium bg-ink text-paper hover:opacity-90">Bygg sökning</button>
        </div>
        {!asked && (
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map(x => <button key={x} type="button" onClick={() => { setWish(x); setAsked(searchFromWish(x, items, knownBrands)) }}
              className="rounded-full border border-kraft-dark px-3 py-1 text-[13.5px] text-ink-soft hover:border-ink">{x}</button>)}
          </div>
        )}
        {asked && <div className="mt-5"><SearchRow s={asked} highlight /></div>}
      </form>

      <section className="mt-12" aria-labelledby="forslag">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="forslag" className="font-display text-[26px] md:text-[30px]">Förslag till dig</h2>
          {budget && <p className="text-[14px] text-muted">{budget.left > 0 ? `Maxpris ${formatSEK(budget.left)} – det som är kvar av budgeten för ${budget.month}.` : `Budgeten för ${budget.month} är slut – sökningarna saknar maxpris.`}</p>}
        </div>
        {suggestions.length === 0
          ? <p className="mt-4 text-ink-soft max-w-[56ch]">Lägg in några plagg och sätt upp bilder eller färger på ditt <a href="#/board" className="underline underline-offset-2">board</a>, så kommer förslag här.</p>
          : <ul className="mt-5 divide-y divide-kraft-dark/70 border-y border-kraft-dark/70">
              {suggestions.map(s => <li key={s.id}><SearchRow s={s} /></li>)}
            </ul>}
        <p className="mt-6 text-[13.5px] text-muted max-w-[60ch]">Sökningarna öppnas på vinted.se, sorterade på nyast först. Appen hämtar inga annonser själv – den bygger bara sökningen åt dig.</p>
      </section>
    </div>
  )
}

function SearchRow({ s, highlight }: { s: Search; highlight?: boolean }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 ${highlight ? '' : 'py-5'}`}>
      <div className="min-w-0 flex-1">
        <div className="text-[16.5px] font-medium leading-snug">{s.title}</div>
        <p className="mt-0.5 text-[14.5px] text-ink-soft leading-relaxed">{s.why}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
          <span>Söker: <span className="text-ink">{s.text}</span></span>
          {s.size && <span>Din storlek: <span className="text-ink">{s.size}</span></span>}
          {s.priceTo && <span>Max: <span className="text-ink tabular-nums">{formatSEK(s.priceTo)}</span></span>}
        </div>
      </div>
      <a href={s.url} target="_blank" rel="noopener noreferrer"
        className={`shrink-0 text-center rounded-full px-6 py-3 text-[14.5px] font-medium ${highlight ? 'bg-ink text-paper hover:opacity-90' : 'border border-kraft-dark hover:border-ink'}`}>
        Öppna på Vinted ↗
      </a>
    </div>
  )
}
