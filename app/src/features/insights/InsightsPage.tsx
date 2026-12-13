import { useMemo, useState } from 'react'
import { useEntries, useItems, useWearLogs } from '../../db/repo'
import { dayRecords, longDate, weekdayOf } from '../../lib/diary'
import { formatSEK, localDate } from '../../lib/format'
import { byCategory, calendarWeeks, colorShare, cpwRanking, wearCounts, wornShare } from '../../lib/insights'
import { learnTaste, topPairs } from '../../lib/stylist/taste'
import { CATEGORY_COLORS, RATINGS, type Item, type Rating } from '../../lib/types'
import { PageHeader } from '../../ui/PageHeader'
import { ItemImage } from '../wardrobe/ItemImage'
import { RATING_STYLE } from '../diary/rating'

const NO_RATING = 'var(--color-muted)'
const EMPTY = 'var(--color-kraft)'

export function InsightsPage() {
  const all = useItems() ?? []
  const items = all.filter(i => i.deletedAt === null)
  const wearLogs = useWearLogs()
  const entries = useEntries()
  const today = localDate()
  const days = useMemo(() => dayRecords(entries, wearLogs), [entries, wearLogs])
  const counts = useMemo(() => wearCounts(wearLogs), [wearLogs])
  const cats = byCategory(items, counts)
  const colors = colorShare(items)
  const cpw = cpwRanking(items, counts)
  const pairs = topPairs(learnTaste(days), 4)
  const value = items.reduce((s, i) => s + (i.purchasePrice ?? 0), 0)
  const totalWears = [...counts.entries()].filter(([id]) => items.some(i => i.id === id)).reduce((s, [, n]) => s + n, 0)
  const priced = items.filter(i => i.purchasePrice)
  const avgCpw = totalWears ? Math.round(priced.reduce((s, i) => s + i.purchasePrice!, 0) / Math.max(1, priced.reduce((s, i) => s + (counts.get(i.id) ?? 0), 0))) : null
  const share = Math.round(wornShare(items, wearLogs, today) * 100)
  const byId = (id: string) => all.find(i => i.id === id)

  if (items.length === 0) return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <PageHeader title="Insikter" intro="Siffror och mönster ur din garderob och dagbok." />
      <p className="font-display text-3xl italic">Inget att räkna på än.</p>
      <p className="mt-2 text-ink-soft">Lägg in plagg och logga några dagar, så fylls sidan.</p>
    </div>
  )

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <PageHeader title="Insikter" right={<span>{items.length} plagg · {totalWears} användningar</span>}
        intro="Siffror och mönster ur din garderob och dagbok – vad som faktiskt används, och vad det kostar." />

      <dl className="grid grid-cols-2 md:grid-cols-4 border-y border-kraft-dark divide-kraft-dark [&>div]:py-4 [&>div]:px-3 md:[&>div]:px-5 [&>div:nth-child(odd)]:border-r md:[&>div]:border-r md:[&>div:last-child]:border-r-0 [&>div:nth-child(-n+2)]:border-b md:[&>div:nth-child(-n+2)]:border-b-0 border-kraft-dark">
        <Stat label="Inköpsvärde" value={formatSEK(value)} />
        <Stat label="Snitt per användning" value={avgCpw === null ? '–' : formatSEK(avgCpw)} />
        <Stat label="Använt senaste 30 dagarna" value={`${share} %`} note={`av garderoben`} />
        <Stat label="Dagar i dagboken" value={String(days.filter(d => d.itemIds.length).length)} note={`${entries.filter(e => e.rating).length} betygsatta`} />
      </dl>

      <Calendar today={today} days={days} />

      <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-16 [&>section]:min-w-0">
        <CategoryBars rows={cats} />
        <section>
          <h2 className="font-display text-3xl">Färgerna i garderoben</h2>
          <p className="mt-1 text-[14px] text-ink-soft">Plaggens huvudfärg, antal plagg.</p>
          <div className="mt-5 flex h-14 gap-[2px]" role="img" aria-label={colors.map(c => `${c.name} ${c.n}`).join(', ')}>
            {colors.map((c, i) => (
              <span key={c.name} title={`${c.name}: ${c.n} plagg`} className={`h-full ${i === 0 ? 'rounded-l-[4px]' : ''} ${i === colors.length - 1 ? 'rounded-r-[4px]' : ''} ${c.name === 'Vit' ? 'shadow-[inset_0_0_0_1px_rgb(34_34_34/.15)]' : ''}`}
                style={{ background: c.hex, flexGrow: c.n }} />
            ))}
          </div>
          <ul className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5">
            {colors.map(c => (
              <li key={c.name} className="flex items-center gap-2 text-[14px]">
                <span className="h-3 w-3 rounded-full shrink-0 border border-ink/15" style={{ background: c.hex }} />
                <span>{c.name}</span><span className="dotted-leader !mx-1" /><span className="tabular-nums text-ink-soft">{c.n}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16 [&>section]:min-w-0">
        <section>
          <h2 className="font-display text-3xl">Kostnad per användning</h2>
          <p className="mt-1 text-[14px] text-ink-soft">Inköpspris delat med antal gånger buren. Lägst först – de som betalat sig.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead><tr className="border-b border-kraft-dark text-left">
                <th className="label text-[9px] text-muted font-normal py-2">Plagg</th>
                <th className="hidden sm:table-cell label text-[9px] text-muted font-normal py-2 text-right">Pris</th>
                <th className="label text-[9px] text-muted font-normal py-2 text-right pl-3">Buren</th>
                <th className="label text-[9px] text-muted font-normal py-2 text-right pl-3 whitespace-nowrap">Per gång</th>
              </tr></thead>
              <tbody className="divide-y divide-dashed divide-ink/15">
                {cpw.map(r => (
                  <tr key={r.item.id}>
                    <td className="py-2 pr-3 max-w-0 w-full"><span className="flex items-center gap-2.5 min-w-0">
                      <span className="h-8 w-8 shrink-0 p-0.5" style={{ background: CATEGORY_COLORS[r.item.category].tag }}><ItemImage item={r.item} size="thumb" className="h-full w-full" /></span>
                      <span className="truncate font-display text-[16px]">{r.item.model}</span>
                    </span></td>
                    <td className="hidden sm:table-cell py-2 text-right tabular-nums text-ink-soft whitespace-nowrap">{formatSEK(r.item.purchasePrice)}</td>
                    <td className="py-2 text-right tabular-nums text-ink-soft">{r.wears}</td>
                    <td className="py-2 text-right tabular-nums font-medium whitespace-nowrap">{r.cpw === null ? 'Aldrig buren' : formatSEK(r.cpw)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="font-display text-3xl">Dina bästa par</h2>
          <p className="mt-1 text-[14px] text-ink-soft">Plagg du burit ihop flest gånger, viktat efter dina betyg i dagboken.</p>
          {pairs.length === 0
            ? <p className="mt-4 text-ink-soft border-l-2 border-stamp pl-3">Logga några dagar i <a href="#/dagbok" className="underline">dagboken</a> så syns mönstren här.</p>
            : <ol className="mt-5 space-y-3">
                {pairs.map((p, n) => {
                  const a = byId(p.a), b = byId(p.b)
                  if (!a || !b) return null
                  return (
                    <li key={p.a + p.b} className="flex items-center gap-3 bg-card rounded-2xl border border-kraft-dark/40 p-2.5">
                      <span className="font-display italic text-2xl text-stamp w-6 text-center">{n + 1}</span>
                      <Thumb item={a} /><span className="font-display text-xl text-muted">+</span><Thumb item={b} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] leading-tight truncate">{a.model} + {b.model}</span>
                        <span className="block label text-[9px] text-muted mt-0.5">{p.n} gånger{p.love ? ` · ${p.love} klockrena` : ''}</span>
                      </span>
                    </li>
                  )
                })}
              </ol>}
        </section>
      </div>
    </div>
  )
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="label text-[9px] text-muted">{label}</dt>
      <dd className="font-display text-3xl md:text-4xl mt-1 tabular-nums">{value}</dd>
      {note && <dd className="text-[13px] text-ink-soft">{note}</dd>}
    </div>
  )
}

function Thumb({ item }: { item: Item }) {
  return <span className="h-11 w-11 shrink-0 p-1" style={{ background: CATEGORY_COLORS[item.category].tag }}><ItemImage item={item} size="thumb" className="h-full w-full" /></span>
}

function Calendar({ today, days }: { today: string; days: ReturnType<typeof dayRecords> }) {
  const weeks = calendarWeeks(today, 18)
  const byDate = new Map(days.map(d => [d.date, d]))
  const [hover, setHover] = useState<string | null>(null)
  const colorOf = (date: string) => {
    const d = byDate.get(date)
    if (!d?.itemIds.length) return EMPTY
    const r = d.entry?.rating
    return r ? RATING_STYLE[r].color : NO_RATING
  }
  const tally = (r: Rating | null) => days.filter(d => d.itemIds.length && d.date >= weeks[0][0] && (r ? d.entry?.rating === r : !d.entry?.rating)).length
  const h = hover ? byDate.get(hover) : null
  const readout = hover
    ? `${weekdayOf(hover)} ${longDate(hover)} · ${h?.itemIds.length ? `${h.itemIds.length} plagg${h.entry?.rating ? ` · ${RATING_STYLE[h.entry.rating].label}` : ' · utan betyg'}` : 'inget loggat'}`
    : 'Peka på en dag för detaljer.'
  return (
    <section className="mt-12">
      <h2 className="font-display text-3xl">Loggade dagar, senaste 18 veckorna</h2>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink-soft">
        {RATINGS.map(r => <li key={r.key} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px]" style={{ background: RATING_STYLE[r.key].color }} />{r.label} <span className="tabular-nums text-muted">{tally(r.key)}</span></li>)}
        <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px]" style={{ background: NO_RATING }} />Utan betyg <span className="tabular-nums text-muted">{tally(null)}</span></li>
        <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px]" style={{ background: EMPTY }} />Inget loggat</li>
      </ul>
      <div className="mt-4 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0">
        <div className="inline-flex gap-2">
        <div className="grid gap-[3px] label text-[8px] text-muted" style={{ gridTemplateRows: 'repeat(7, 1fr)' }} aria-hidden>
          {['Mån', '', 'Ons', '', 'Fre', '', 'Sön'].map((d, i) => <span key={i} className="h-4 md:h-5 leading-4 md:leading-5">{d}</span>)}
        </div>
        <div className="inline-grid grid-flow-col gap-[3px]" style={{ gridTemplateRows: 'repeat(7, 1fr)' }} onMouseLeave={() => setHover(null)}>
          {weeks.flat().map(date => {
            const future = date > today
            return future ? <span key={date} className="h-4 w-4 md:h-5 md:w-5" aria-hidden /> : (
              <a key={date} href={`#/dagbok?dag=${date}`} onMouseEnter={() => setHover(date)} onFocus={() => setHover(date)}
                aria-label={`${weekdayOf(date)} ${longDate(date)}`}
                className={`h-4 w-4 md:h-5 md:w-5 rounded-[3px] transition-transform hover:scale-125 focus-visible:outline-2 focus-visible:outline-ink ${date === today ? 'ring-1 ring-ink ring-offset-1 ring-offset-paper' : ''}`}
                style={{ background: colorOf(date) }} />
            )
          })}
        </div>
        </div>
      </div>
      <p className="mt-2 text-[13px] text-ink-soft min-h-5" aria-live="polite">{readout}</p>
    </section>
  )
}

function CategoryBars({ rows }: { rows: { category: string; wears: number; items: number }[] }) {
  const max = Math.max(1, ...rows.map(r => r.wears))
  const [hover, setHover] = useState<string | null>(null)
  return (
    <section>
      <h2 className="font-display text-3xl">Användning per kategori</h2>
      <p className="mt-1 text-[14px] text-ink-soft">Antal gånger buren, alla plagg i kategorin.</p>
      <ul className="mt-5 space-y-2.5" onMouseLeave={() => setHover(null)}>
        {rows.map(r => (
          <li key={r.category} onMouseEnter={() => setHover(r.category)} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-[14px]">
            <span className="truncate">{r.category}</span>
            <span className="h-4 bg-kraft/50 rounded-r-[4px]">
              <span className="block h-full rounded-r-[4px] transition-colors" style={{ width: `${(r.wears / max) * 100}%`, minWidth: r.wears ? 4 : 0, background: hover && hover !== r.category ? '#9c978a' : 'var(--color-ink-soft)' }} />
            </span>
            <span className="tabular-nums w-24 text-right text-ink-soft">{hover === r.category ? `${r.items} plagg · ${r.wears}` : r.wears}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
