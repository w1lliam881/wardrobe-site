import { useMemo, useState } from 'react'
import { useItems, useWearCounts } from '../../db/repo'
import { filterItems, sortItems, summarize } from '../../lib/wardrobe'
import { formatSEK } from '../../lib/format'
import { emptyFilters, type Filters, type SortKey } from '../../lib/types'
import { Sheet } from '../../ui/Sheet'
import { ItemCard } from './ItemCard'
import { ItemDetail } from './ItemDetail'
import { ItemForm } from './ItemForm'
import { ExtraFilters, Toolbar } from './Toolbar'

type Panel = { kind: 'detail'; id: string } | { kind: 'edit'; id: string } | { kind: 'new' } | { kind: 'filters' } | null

export function WardrobePage() {
  const items = useItems()
  const wearCounts = useWearCounts()
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [sort, setSort] = useState<SortKey>('newest')
  const [panel, setPanel] = useState<Panel>(null)
  const close = () => setPanel(null)

  const all = items ?? []
  const shown = useMemo(() => sortItems(filterItems(all, filters), sort, wearCounts), [all, filters, sort, wearCounts])
  const stats = summarize(all)
  const current = panel && 'id' in panel ? all.find(i => i.id === panel.id) : undefined
  const activeExtra = filters.colors.length + filters.fits.length + filters.conditions.length
  const isFiltered = filters.query !== '' || filters.categories.length > 0 || activeExtra > 0

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <header className="pt-[max(env(safe-area-inset-top),1.25rem)] md:pt-10 pb-6 relative">
        <div className="flex justify-between label text-muted">
          <span>Arkivet · Avd. 01</span>
          <span className="hidden sm:inline">Katalog över ägda plagg</span>
          <span>{new Date().toLocaleDateString('sv-SE', { month: 'long', year: 'numeric' })}</span>
        </div>
        <div className="mt-5 md:mt-8 flex flex-wrap items-end gap-x-4 gap-y-2 md:gap-8">
          <h1 className="font-display text-[clamp(3.4rem,13vw,8.5rem)] leading-[.82] tracking-[-0.035em]">
            Garde<span className="italic font-light text-stamp">roben</span>
          </h1>
          <span className="stamp text-[11px] md:text-sm rotate-[8deg] mb-2 md:mb-5 px-2 py-1 whitespace-nowrap">{stats.count} plagg</span>
        </div>
        <div className="mt-5 border-t-2 border-ink pt-4 grid grid-cols-3 gap-2 md:flex md:gap-4 items-center">
          {[
            { k: 'Inköpsvärde', short: 'Inköpt', v: formatSEK(stats.totalPurchase), bg: '#ecebd6', r: '-1.5deg' },
            { k: 'Andrahandsvärde', short: 'Andrahand', v: formatSEK(stats.totalResale), bg: '#cae2d1', r: '1deg' },
            { k: 'Burna totalt', short: 'Buren', v: `${Object.values(wearCounts).reduce((a, b) => a + b, 0)} ggr`, bg: '#cad5e2', r: '-0.5deg' },
          ].map(s => (
            <div key={s.k} className="px-2.5 md:px-3.5 py-2 min-w-0 border border-ink/15 rounded-sm" style={{ background: s.bg, transform: `rotate(${s.r})` }}>
              <div className="label text-ink-soft text-[8.5px] md:text-[9px]"><span className="md:hidden">{s.short}</span><span className="hidden md:inline">{s.k}</span></div>
              <div className="font-display text-[15px] md:text-2xl leading-tight whitespace-nowrap">{s.v}</div>
            </div>
          ))}
          <p className="hidden lg:block ml-auto max-w-xs font-display italic text-ink-soft leading-snug">Allt du äger, katalogiserat med kärlek – och lite för noggrant.</p>
        </div>
      </header>

      <div className="sticky top-0 z-30 -mx-5 px-5 md:-mx-10 md:px-10 lg:-mx-14 lg:px-14 py-3 bg-paper/92 backdrop-blur-sm border-b border-kraft-dark/60">
        <Toolbar filters={filters} setFilters={setFilters} sort={sort} setSort={setSort} onMore={() => setPanel({ kind: 'filters' })} activeExtra={activeExtra} />
      </div>

      <div className="flex justify-between items-baseline mt-5 label text-muted">
        <span>{isFiltered ? `${shown.length} av ${stats.count} plagg` : `Visar alla ${stats.count}`}</span>
        {isFiltered && <button onClick={() => setFilters(emptyFilters)} className="underline hover:text-stamp">Rensa allt</button>}
      </div>

      {items && shown.length === 0 && (
        <div className="py-20 text-center">
          <p className="font-display text-3xl italic">{stats.count === 0 ? 'Arkivet är tomt.' : 'Inga plagg matchar.'}</p>
          <p className="mt-2 text-ink-soft">{stats.count === 0 ? 'Fota ditt första plagg liggande mot en lugn bakgrund.' : 'Prova att ta bort något filter.'}</p>
          {stats.count === 0 && <button onClick={() => setPanel({ kind: 'new' })} className="mt-6 label px-5 py-3 bg-ink text-paper">+ Första plagget</button>}
        </div>
      )}

      <ul className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 md:gap-x-7 gap-y-6 md:gap-y-10">
        {shown.map((item, i) => (
          <li key={item.id} className="max-md:even:translate-y-4 md:[&:nth-child(3n+2)]:mt-6">
            <ItemCard item={item} index={i} wears={wearCounts[item.id] ?? 0} onOpen={() => setPanel({ kind: 'detail', id: item.id })} />
          </li>
        ))}
      </ul>

      <button onClick={() => setPanel({ kind: 'new' })} aria-label="Lägg till plagg"
        className="fixed z-40 right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-10 md:right-10 h-16 w-16 rounded-full bg-stamp text-paper shadow-[0_5px_0_#9a440c,0_12px_24px_rgb(0_0_0/.15)] active:translate-y-1 active:shadow-[0_2px_0_#9a440c] transition-all grid place-items-center rotate-[-8deg] hover:rotate-0">
        <span className="font-display text-3xl leading-none -mt-1">+</span>
      </button>

      <Sheet open={panel?.kind === 'filters'} onClose={close} title="Fler filter">
        <ExtraFilters filters={filters} setFilters={setFilters} />
      </Sheet>
      <Sheet open={panel?.kind === 'new'} onClose={close} title="Nytt plagg">
        <ItemForm onDone={id => setPanel({ kind: 'detail', id })} />
      </Sheet>
      <Sheet open={panel?.kind === 'detail' && !!current} onClose={close} title={current ? `Plagg · ${current.category}` : ''} wide>
        {current && <ItemDetail item={current} onEdit={() => setPanel({ kind: 'edit', id: current.id })} onDeleted={close} />}
      </Sheet>
      <Sheet open={panel?.kind === 'edit' && !!current} onClose={close} title="Redigera plagg">
        {current && <ItemForm item={current} onDone={id => setPanel({ kind: 'detail', id })} />}
      </Sheet>
    </div>
  )
}
