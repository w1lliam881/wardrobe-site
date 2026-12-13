import { CATEGORIES, CATEGORY_COLORS, COLORS, CONDITIONS, FITS, type Filters, type SortKey } from '../../lib/types'

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'newest', label: 'Senast tillagd' },
  { key: 'brand', label: 'Märke A–Ö' },
  { key: 'price', label: 'Pris' },
  { key: 'mostWorn', label: 'Flest looks' },
]

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter(x => x !== v) : [...list, v]
}

export function Chip({ active, onClick, children, color }: { active: boolean; onClick: () => void; children: React.ReactNode; color?: { tag: string; deep: string } }) {
  return (
    <button onClick={onClick} aria-pressed={active}
      style={color ? (active ? { background: color.tag, borderColor: color.deep, color: '#1f1b16', boxShadow: `inset 0 -2px 0 ${color.deep}` } : undefined) : undefined}
      className={`shrink-0 label px-3 py-1.5 rounded-full border-[1.5px] transition-colors ${active ? (color ? '' : 'bg-ink text-paper border-ink') : 'border-kraft-dark text-ink-soft hover:border-ink'}`}>
      {color && <span className="inline-block h-2 w-2 rounded-full mr-1.5 -mt-px align-middle" style={{ background: color.deep }} />}
      {children}
    </button>
  )
}

export function Toolbar({ filters, setFilters, sort, setSort, onMore, activeExtra }: {
  filters: Filters; setFilters: (f: Filters) => void; sort: SortKey; setSort: (s: SortKey) => void; onMore: () => void; activeExtra: number
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-2.5 items-center">
        <label className="flex-1 min-w-0 flex items-center gap-2 rounded-full bg-card px-4 py-2.5 shadow-[var(--lift)] focus-within:ring-2 focus-within:ring-brass">
          <span className="label text-muted">Sök</span>
          <input value={filters.query} onChange={e => setFilters({ ...filters, query: e.target.value })}
            placeholder="märke, modell, tagg…" className="flex-1 bg-transparent outline-none text-[16px] placeholder:text-muted/70 min-w-0" />
          {filters.query && <button onClick={() => setFilters({ ...filters, query: '' })} className="label text-muted" aria-label="Rensa sökning">✕</button>}
        </label>
        <label className="shrink-0">
          <span className="sr-only">Sortera</span>
          <select value={sort} onChange={e => setSort(e.target.value as SortKey)} className="rounded-full bg-card text-ink px-4 py-3 shadow-[var(--lift)] outline-none text-[14px] font-semibold">
            {SORTS.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap">
        <Chip active={filters.categories.length === 0} onClick={() => setFilters({ ...filters, categories: [] })}>Alla</Chip>
        {CATEGORIES.map(c => <Chip key={c} color={CATEGORY_COLORS[c]} active={filters.categories.includes(c)} onClick={() => setFilters({ ...filters, categories: toggle(filters.categories, c) })}>{c}</Chip>)}
        <button onClick={onMore} className="shrink-0 label px-3 py-1.5 rounded-full border-[1.5px] border-dashed border-kraft-dark text-ink hover:border-ink">
          Fler filter{activeExtra > 0 && <span className="ml-1.5 inline-grid place-items-center h-4 w-4 rounded-full bg-stamp text-paper text-[11.5px] tracking-normal">{activeExtra}</span>}
        </button>
      </div>
    </div>
  )
}

export function ExtraFilters({ filters, setFilters }: { filters: Filters; setFilters: (f: Filters) => void }) {
  return (
    <div className="p-5 space-y-6">
      <section>
        <h3 className="label text-muted mb-3">Färg</h3>
        <div className="flex flex-wrap gap-2">
          {COLORS.map(c => (
            <button key={c.name} onClick={() => setFilters({ ...filters, colors: toggle(filters.colors, c.name) })} aria-pressed={filters.colors.includes(c.name)}
              className={`flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border ${filters.colors.includes(c.name) ? 'border-ink bg-ink text-paper' : 'border-kraft-dark'}`}>
              <span className="h-4 w-4 rounded-full border border-ink/20" style={{ background: c.hex }} />
              <span className="text-sm">{c.name}</span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3 className="label text-muted mb-3">Passform</h3>
        <div className="flex flex-wrap gap-2">{FITS.map(f => <Chip key={f} active={filters.fits.includes(f)} onClick={() => setFilters({ ...filters, fits: toggle(filters.fits, f) })}>{f}</Chip>)}</div>
      </section>
      <section>
        <h3 className="label text-muted mb-3">Skick</h3>
        <div className="flex flex-wrap gap-2">{CONDITIONS.map(f => <Chip key={f} active={filters.conditions.includes(f)} onClick={() => setFilters({ ...filters, conditions: toggle(filters.conditions, f) })}>{f}</Chip>)}</div>
      </section>
      <button onClick={() => setFilters({ ...filters, colors: [], fits: [], conditions: [] })} className="label underline text-muted">Rensa dessa filter</button>
    </div>
  )
}
