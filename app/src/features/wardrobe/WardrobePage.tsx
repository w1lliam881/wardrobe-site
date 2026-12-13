import { PageHeader } from '../../ui/PageHeader'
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
      <PageHeader title="Garderoben" stamp={`${stats.count} plagg`}>
        <dl className="mt-6 grid grid-cols-3 gap-2 md:flex md:gap-3">
          {[
            { k: 'Inköpsvärde', short: 'Inköpt', v: formatSEK(stats.totalPurchase) },
            { k: 'Andrahandsvärde', short: 'Andrahand', v: formatSEK(stats.totalResale) },
            { k: 'Burna totalt', short: 'Buren', v: `${Object.values(wearCounts).reduce((a, b) => a + b, 0)} ggr` },
          ].map(s => (
            <div key={s.k} className="min-w-0 rounded-2xl bg-card px-3.5 md:px-5 py-2.5 md:py-3 shadow-[var(--lift)]">
              <dt className="text-[12px] md:text-[13px] font-semibold text-muted"><span className="md:hidden">{s.short}</span><span className="hidden md:inline">{s.k}</span></dt>
              <dd className="font-display font-bold text-[16px] md:text-2xl leading-tight whitespace-nowrap tabular-nums">{s.v}</dd>
            </div>
          ))}
        </dl>
      </PageHeader>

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
          {stats.count === 0 && <button onClick={() => setPanel({ kind: 'new' })} className="mt-6 label px-5 py-3 bg-ink text-paper rounded-full">+ Första plagget</button>}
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
        className="fixed z-40 right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-10 md:right-10 h-16 w-16 rounded-full bg-brass text-paper shadow-[var(--lift)] active:translate-y-1 active:shadow-[0_2px_0_#9a440c] transition-all grid place-items-center rotate-[-8deg] hover:rotate-0">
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
