import { PageHeader } from '../../ui/PageHeader'
import { useMemo, useState } from 'react'
import { useItems, useOutfits } from '../../db/repo'
import { lookCounts } from '../../lib/outfits'
import { filterItems, sortItems, summarize } from '../../lib/wardrobe'
import { formatSEK } from '../../lib/format'
import { emptyFilters, type Filters, type SortKey } from '../../lib/types'
import { Sheet } from '../../ui/Sheet'
import { ItemCard } from './ItemCard'
import { ItemDetail } from './ItemDetail'
import { ItemForm } from './ItemForm'
import { BulkImport } from './BulkImport'
import { IMPORT_TAG } from '../../lib/bulkImport'
import { ExtraFilters, Toolbar } from './Toolbar'

type Panel = { kind: 'detail'; id: string } | { kind: 'edit'; id: string } | { kind: 'new' } | { kind: 'import' } | { kind: 'filters' } | null

export function WardrobePage() {
  const items = useItems()
  const outfits = useOutfits()
  const looks = useMemo(() => lookCounts(outfits ?? []), [outfits])
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [sort, setSort] = useState<SortKey>('newest')
  const [panel, setPanel] = useState<Panel>(null)
  const close = () => setPanel(null)

  const all = items ?? []
  const shown = useMemo(() => sortItems(filterItems(all, filters), sort, looks), [all, filters, sort, looks])
  const stats = summarize(all)
  const current = panel && 'id' in panel ? all.find(i => i.id === panel.id) : undefined
  const activeExtra = filters.colors.length + filters.fits.length + filters.conditions.length
  const isFiltered = filters.query !== '' || filters.categories.length > 0 || activeExtra > 0

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <PageHeader title="Garderoben" stamp={`${stats.count} plagg`}>
        <dl className="mt-6 grid grid-cols-3 md:flex md:gap-12 border-t border-kraft-dark/70 pt-4">
          {[
            { k: 'Inköpsvärde', short: 'Inköpt', v: formatSEK(stats.totalPurchase) },
            { k: 'Andrahandsvärde', short: 'Andrahand', v: formatSEK(stats.totalResale) },
            { k: 'Sparade looks', short: 'Looks', v: String((outfits ?? []).filter(o => o.deletedAt === null).length) },
          ].map(s => (
            <div key={s.k} className="min-w-0">
              <dt className="text-[12.5px] md:text-[13px] text-muted"><span className="md:hidden">{s.short}</span><span className="hidden md:inline">{s.k}</span></dt>
              <dd className="font-display text-[18px] md:text-[26px] leading-tight whitespace-nowrap tabular-nums mt-0.5">{s.v}</dd>
            </div>
          ))}
        </dl>
      </PageHeader>

      <div className="sticky top-0 z-30 -mx-5 px-5 md:-mx-10 md:px-10 lg:-mx-14 lg:px-14 py-3 bg-paper/92 backdrop-blur-sm border-b border-kraft-dark/60">
        <Toolbar filters={filters} setFilters={setFilters} sort={sort} setSort={setSort} onMore={() => setPanel({ kind: 'filters' })} activeExtra={activeExtra} />
      </div>

      <div className="flex justify-between items-baseline mt-5 label text-muted">
        <span>{isFiltered ? `${shown.length} av ${stats.count} plagg` : `Visar alla ${stats.count}`}</span>
        <span className="flex gap-4">
          {isFiltered && <button onClick={() => setFilters(emptyFilters)} className="underline hover:text-stamp">Rensa allt</button>}
          <button onClick={() => setPanel({ kind: 'import' })} className="underline hover:text-ink">Importera bilder</button>
        </span>
      </div>

      {items && shown.length === 0 && (
        <div className="py-20 text-center">
          <p className="font-display text-3xl italic">{stats.count === 0 ? 'Arkivet är tomt.' : 'Inga plagg matchar.'}</p>
          <p className="mt-2 text-ink-soft">{stats.count === 0 ? 'Fota ditt första plagg liggande mot en lugn bakgrund.' : 'Prova att ta bort något filter.'}</p>
          {stats.count === 0 && <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => setPanel({ kind: 'new' })} className="label px-5 py-3 bg-ink text-paper rounded-full">+ Första plagget</button>
            <button onClick={() => setPanel({ kind: 'import' })} className="label px-5 py-3 border border-kraft-dark rounded-full">Importera zip</button>
          </div>}
        </div>
      )}

      <ul className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-3 md:gap-x-5 gap-y-7 md:gap-y-10">
        {shown.map(item => (
          <li key={item.id}>
            <ItemCard item={item} looks={looks[item.id] ?? 0} onOpen={() => setPanel({ kind: 'detail', id: item.id })} />
          </li>
        ))}
      </ul>

      <button onClick={() => setPanel({ kind: 'new' })} aria-label="Lägg till plagg"
        className="fixed z-40 right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-10 md:right-10 h-16 w-16 rounded-full bg-brass text-paper shadow-lg active:scale-95 transition-transform grid place-items-center">
        <span className="text-3xl font-light leading-none -mt-1">+</span>
      </button>

      <Sheet open={panel?.kind === 'filters'} onClose={close} title="Fler filter">
        <ExtraFilters filters={filters} setFilters={setFilters} />
      </Sheet>
      <Sheet open={panel?.kind === 'new'} onClose={close} title="Nytt plagg">
        <ItemForm onDone={id => setPanel({ kind: 'detail', id })} />
      </Sheet>
      <Sheet open={panel?.kind === 'import'} onClose={close} title="Importera bilder">
        <BulkImport knownBrands={[...new Set(all.map(i => i.brand).filter(Boolean))]}
          onShow={() => { setFilters({ ...emptyFilters, query: IMPORT_TAG }); close() }} />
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
