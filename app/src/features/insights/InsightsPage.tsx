import { useMemo, useState } from 'react'
import { useItems, useOutfits } from '../../db/repo'
import { formatSEK } from '../../lib/format'
import { byCategory, colorShare } from '../../lib/insights'
import { lookCounts } from '../../lib/outfits'
import { learnTasteFromLooks, topPairs } from '../../lib/stylist/taste'
import type { Item } from '../../lib/types'
import { PageHeader } from '../../ui/PageHeader'
import { ItemImage } from '../wardrobe/ItemImage'

/** Numbers and patterns from the wardrobe and the saved looks. */
export function InsightsPage() {
  const all = useItems() ?? []
  const outfits = (useOutfits() ?? []).filter(o => o.deletedAt === null)
  const items = all.filter(i => i.deletedAt === null)
  const looks = useMemo(() => lookCounts(outfits), [outfits])
  const counts = useMemo(() => new Map(Object.entries(looks)), [looks])
  const cats = byCategory(items, counts)
  const colors = colorShare(items)
  const pairs = topPairs(learnTasteFromLooks(outfits), 4)
  const value = items.reduce((s, i) => s + (i.purchasePrice ?? 0), 0)
  const resale = items.reduce((s, i) => s + (i.resaleValue ?? 0), 0)
  const used = items.filter(i => looks[i.id]).length
  const ranked = [...items].sort((a, b) => (looks[b.id] ?? 0) - (looks[a.id] ?? 0))
  const most = ranked.filter(i => looks[i.id]).slice(0, 6)
  const unused = ranked.filter(i => !looks[i.id]).sort((a, b) => (b.purchasePrice ?? 0) - (a.purchasePrice ?? 0)).slice(0, 6)
  const byId = (id: string) => all.find(i => i.id === id)

  if (items.length === 0) return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1200px]">
      <PageHeader title="Insikter" intro="Siffror och mönster ur din garderob och dina looks." />
      <p className="text-[18px]">Inget att räkna på än.</p>
      <p className="mt-1 text-ink-soft">Lägg in plagg och spara några looks, så fylls sidan.</p>
    </div>
  )

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1200px]">
      <PageHeader title="Insikter" right={<span>{items.length} plagg · {outfits.length} looks</span>}
        intro="Siffror och mönster ur din garderob och dina looks – vad som kommer till användning, och vad det är värt." />

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-y-6 border-t border-kraft-dark/70 pt-5">
        <Stat label="Inköpsvärde" value={formatSEK(value)} />
        <Stat label="Andrahandsvärde" value={formatSEK(resale)} />
        <Stat label="Med i någon look" value={`${Math.round((used / items.length) * 100)} %`} note={`${used} av ${items.length} plagg`} />
        <Stat label="Sparade looks" value={String(outfits.length)} />
      </dl>

      <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-16 [&>section]:min-w-0">
        <ItemList title="Mest använda" note="Plaggen som finns med i flest av dina looks." items={most} looks={looks}
          empty={<>Spara några <a href="#/studio" className="underline underline-offset-2">looks</a> så syns det här.</>} />
        <ItemList title="Inte med i någon look" note="Dyrast först. Prova dem i en ny look – eller sälj dem vidare." items={unused} looks={looks}
          empty="Alla plagg är med i minst en look." showPrice />
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-16 [&>section]:min-w-0">
        <CategoryBars rows={cats.map(r => ({ category: r.category, items: r.items, n: r.wears }))} />
        <section>
          <h2 className="font-display text-[26px]">Färgerna i garderoben</h2>
          <p className="mt-1 text-[14px] text-muted">Plaggens huvudfärg, antal plagg.</p>
          <div className="mt-5 flex h-12 gap-[2px] rounded-md overflow-hidden" role="img" aria-label={colors.map(c => `${c.name} ${c.n}`).join(', ')}>
            {colors.map(c => <span key={c.name} title={`${c.name}: ${c.n} plagg`} className="h-full" style={{ background: c.hex, flexGrow: c.n }} />)}
          </div>
          <ul className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5">
            {colors.map(c => (
              <li key={c.name} className="flex items-center gap-2 text-[14px]">
                <span className="h-3 w-3 rounded-full shrink-0 border border-kraft-dark" style={{ background: c.hex }} />
                <span>{c.name}</span><span className="ml-auto tabular-nums text-muted">{c.n}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-14 max-w-2xl">
        <h2 className="font-display text-[26px]">Dina bästa par</h2>
        <p className="mt-1 text-[14px] text-muted">Plagg som oftast hamnar i samma look.</p>
        {pairs.length === 0
          ? <p className="mt-4 text-ink-soft">När du sparat några looks syns mönstren här.</p>
          : <ol className="mt-4 divide-y divide-kraft-dark/60 border-y border-kraft-dark/60">
              {pairs.map(p => {
                const a = byId(p.a), b = byId(p.b)
                if (!a || !b) return null
                return (
                  <li key={p.a + p.b} className="flex items-center gap-3 py-3">
                    <Thumb item={a} /><span className="text-muted">+</span><Thumb item={b} />
                    <span className="min-w-0 flex-1 text-[14.5px] leading-tight truncate">{a.model} + {b.model}</span>
                    <span className="text-[13.5px] text-muted tabular-nums whitespace-nowrap">{p.n} {p.n === 1 ? 'look' : 'looks'}</span>
                  </li>
                )
              })}
            </ol>}
      </section>
    </div>
  )
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="font-display text-[26px] md:text-[32px] mt-0.5 tabular-nums">{value}</dd>
      {note && <dd className="text-[13px] text-muted">{note}</dd>}
    </div>
  )
}

function Thumb({ item }: { item: Item }) {
  return <span className="h-11 w-11 shrink-0 p-1 rounded-md bg-kraft/70"><ItemImage item={item} size="thumb" className="h-full w-full" /></span>
}

function ItemList({ title, note, items, looks, empty, showPrice }: { title: string; note: string; items: Item[]; looks: Record<string, number>; empty: React.ReactNode; showPrice?: boolean }) {
  return (
    <section>
      <h2 className="font-display text-[26px]">{title}</h2>
      <p className="mt-1 text-[14px] text-muted">{note}</p>
      {items.length === 0
        ? <p className="mt-4 text-ink-soft">{empty}</p>
        : <ul className="mt-4 divide-y divide-kraft-dark/60 border-y border-kraft-dark/60">
            {items.map(i => (
              <li key={i.id} className="flex items-center gap-3 py-2.5">
                <Thumb item={i} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] uppercase tracking-[.06em] text-muted truncate">{i.brand}</span>
                  <span className="block text-[15px] truncate">{i.model}</span>
                </span>
                <span className="text-[14px] text-ink-soft tabular-nums whitespace-nowrap">{showPrice ? formatSEK(i.purchasePrice) : (looks[i.id] === 1 ? '1 look' : `${looks[i.id]} looks`)}</span>
              </li>
            ))}
          </ul>}
    </section>
  )
}

function CategoryBars({ rows }: { rows: { category: string; n: number; items: number }[] }) {
  const max = Math.max(1, ...rows.map(r => r.n))
  const [hover, setHover] = useState<string | null>(null)
  return (
    <section>
      <h2 className="font-display text-[26px]">Kategorier i looks</h2>
      <p className="mt-1 text-[14px] text-muted">Hur ofta plagg ur varje kategori finns med i en look.</p>
      <ul className="mt-5 space-y-2.5" onMouseLeave={() => setHover(null)}>
        {rows.map(r => (
          <li key={r.category} onMouseEnter={() => setHover(r.category)} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-[14px]">
            <span className="truncate">{r.category}</span>
            <span className="h-3 bg-kraft/70 rounded-full">
              <span className="block h-full rounded-full transition-opacity" style={{ width: `${(r.n / max) * 100}%`, minWidth: r.n ? 6 : 0, background: 'var(--color-ink)', opacity: hover && hover !== r.category ? .35 : 1 }} />
            </span>
            <span className="tabular-nums w-24 text-right text-muted">{hover === r.category ? `${r.items} plagg · ${r.n}` : r.n}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
