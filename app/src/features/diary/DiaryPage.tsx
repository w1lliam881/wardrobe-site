import { useMemo, useState } from 'react'
import { useEntries, useItems, useOutfits, useWearLogs } from '../../db/repo'
import { addDays, dayRecords, longDate, monthName, relativeDay, streak, type DayRecord } from '../../lib/diary'
import { localDate } from '../../lib/format'
import { currentSeason, suggestOutfits } from '../../lib/stylist/engine'
import { learnTaste } from '../../lib/stylist/taste'
import { CATEGORY_COLORS, type Item } from '../../lib/types'
import { PageHeader } from '../../ui/PageHeader'
import { Sheet } from '../../ui/Sheet'
import { OutfitCollage } from '../studio/OutfitCollage'
import { DayPicture } from './DayPicture'
import { EntryEditor } from './EntryEditor'
import { FilmStrip } from './FilmStrip'
import { RATING_STYLE } from './rating'

type Editing = { date: string; initialItemIds?: string[] }

export function DiaryPage({ openNew, date }: { openNew: boolean; date: string | null }) {
  const items = useItems() ?? []
  const outfits = useOutfits() ?? []
  const wearLogs = useWearLogs()
  const entries = useEntries()
  const today = localDate()
  const days = useMemo(() => dayRecords(entries, wearLogs), [entries, wearLogs])
  const [showAll, setShowAll] = useState(false)
  const [editing, setEditing] = useState<Editing | null>(openNew ? { date: today } : date ? { date } : null)
  const byDate = new Map(days.map(d => [d.date, d]))
  const todayRec = byDate.get(today)
  const yesterday = byDate.get(addDays(today, -1)) ?? null
  const run = streak(days, today)
  const itemsOf = (d: DayRecord) => d.itemIds.map(id => items.find(i => i.id === id)).filter((i): i is Item => !!i)
  const live = items.filter(i => i.deletedAt === null)

  const suggestion = useMemo(() => {
    if (todayRec?.itemIds.length) return null
    return suggestOutfits({ items, wearLogs, outfits, occasion: null, season: currentSeason(today), today, limit: 1, taste: learnTaste(days) })[0] ?? null
  }, [items, wearLogs, outfits, today, days, todayRec])

  const allPast = days.filter(d => d.date !== today && d.itemIds.length > 0)
  const cutoff = addDays(today, -45)
  const past = showAll ? allPast : allPast.filter(d => d.date >= cutoff)
  const older = allPast.length - past.length
  const months = new Map<string, DayRecord[]>()
  for (const d of past) months.set(d.date.slice(0, 7), [...(months.get(d.date.slice(0, 7)) ?? []), d])

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <PageHeader title="Dagboken" stamp={run >= 2 ? `${run} dagar i rad` : undefined}
        right={<span>{days.filter(d => d.itemIds.length).length} dagar loggade</span>}
        intro="Logga vad du har på dig. Varje dag lär stylisten vad du faktiskt tycker om." />

      <FilmStrip today={today} days={days} items={items} onOpen={d => setEditing({ date: d })} />

      <section className="mt-10 md:mt-14 grid md:grid-cols-[minmax(0,380px)_1fr] gap-8 md:gap-14 items-start">
        {todayRec?.itemIds.length ? (
          <>
            <figure className="polaroid -rotate-2 max-w-[270px] md:max-w-[330px] mx-auto md:mx-0 w-full">
              <DayPicture photoId={todayRec.entry?.photoId ?? null} items={itemsOf(todayRec)} size="full" />
              <figcaption className="py-3 px-1 flex items-baseline justify-between">
                <span className="font-display italic text-xl">Idag, {longDate(today)}</span>
                {todayRec.entry?.rating && <span className="stamp text-[11px]" style={{ color: RATING_STYLE[todayRec.entry.rating].color, rotate: `${RATING_STYLE[todayRec.entry.rating].rot}deg` }}>{RATING_STYLE[todayRec.entry.rating].label}</span>}
              </figcaption>
            </figure>
            <div>
              <h2 className="font-display text-4xl md:text-5xl leading-[1.02]">Dagens outfit<br /><span className="italic text-ink-soft">är loggad.</span></h2>
              <ul className="mt-6 divide-y divide-dashed divide-ink/15 max-w-md">
                {itemsOf(todayRec).map(i => (
                  <li key={i.id} className="flex items-center gap-3 py-2">
                    <span className="h-3 w-3 rounded-full shrink-0" style={{ background: CATEGORY_COLORS[i.category].deep }} />
                    <span className="font-display text-lg leading-tight truncate flex-1">{i.model}</span>
                    <span className="label text-[9px] text-muted">{i.category}</span>
                  </li>
                ))}
              </ul>
              {todayRec.entry?.note && <p className="mt-4 font-display italic text-lg text-ink-soft border-l-2 border-stamp pl-3 max-w-md">”{todayRec.entry.note}”</p>}
              {!todayRec.entry?.rating && <p className="mt-4 text-ink-soft max-w-md">Lägg till hur det kändes – det är det som gör stylisten bättre.</p>}
              <button onClick={() => setEditing({ date: today })} className="mt-6 label px-5 py-3 border-[1.5px] border-ink hover:bg-ink hover:text-paper rounded-full">
                {todayRec.entry?.rating ? 'Redigera dagen' : 'Betygsätt och lägg till foto'}
              </button>
            </div>
          </>
        ) : (
          <>
            <button onClick={() => setEditing({ date: today })} className="group polaroid -rotate-2 max-w-[250px] md:max-w-[330px] mx-auto md:mx-0 w-full text-left hover:rotate-0 transition-transform duration-300">
              <div className="aspect-[4/5] dashed-frame border border-dashed border-ink/25 grid place-items-center text-center px-8">
                <span>
                  <span className="block font-display text-6xl text-stamp leading-none">+</span>
                  <span className="block mt-3 font-display italic text-xl text-ink-soft">Fota spegeln eller välj plaggen</span>
                </span>
              </div>
              <span className="block py-3 px-1 font-display italic text-xl">Idag, {longDate(today)}</span>
            </button>
            <div>
              <h2 className="font-display text-4xl md:text-5xl leading-[1.02]">Vad har du<br /><span className="italic">på dig idag?</span></h2>
              {live.length === 0
                ? <p className="mt-4 text-ink-soft max-w-md">Lägg först in dina plagg i <a href="#/" className="underline">garderoben</a> – sedan kan du logga dem här.</p>
                : <>
                    <button onClick={() => setEditing({ date: today })} className="mt-6 label px-6 py-3.5 bg-ink text-paper hover:bg-stamp rounded-full">Logga dagens outfit</button>
                    <div className="mt-8 space-y-3 max-w-xl">
                      {yesterday && yesterday.itemIds.length > 0 && (
                        <QuickFill title="Samma som igår" sub={`${yesterday.itemIds.length} plagg`} items={itemsOf(yesterday)} onClick={() => setEditing({ date: today, initialItemIds: yesterday.itemIds })} />
                      )}
                      {suggestion && (
                        <QuickFill title="Stylistens förslag" sub={suggestion.reasons[0]} items={suggestion.itemIds.map(id => items.find(i => i.id === id)!)} onClick={() => setEditing({ date: today, initialItemIds: suggestion.itemIds })} />
                      )}
                    </div>
                  </>}
            </div>
          </>
        )}
      </section>

      <section className="mt-16">
        {past.length === 0 ? (
          <p className="text-ink-soft border-t border-kraft-dark pt-6">Tidigare dagar hamnar här, som ett fotoalbum.</p>
        ) : [...months.entries()].map(([month, ds]) => (
          <div key={month} className="mt-10 first:mt-0">
            <h2 className="flex items-baseline gap-3 border-t border-kraft-dark pt-2">
              <span className="font-display text-3xl md:text-4xl capitalize">{monthName(`${month}-01`)}</span>
              <span className="label text-muted">{month.slice(0, 4)} · {ds.length} {ds.length === 1 ? 'dag' : 'dagar'}</span>
            </h2>
            <ol className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-8 md:gap-x-6">
              {ds.map((d, n) => {
                const r = d.entry?.rating
                return (
                  <li key={d.date}>
                    <button onClick={() => setEditing({ date: d.date })} className="block w-full text-left polaroid transition-transform duration-300 hover:-translate-y-1"
                      style={{ rotate: `${[-1.5, 1.2, -0.6, 1.8, -1][n % 5]}deg` }}>
                      <DayPicture photoId={d.entry?.photoId ?? null} items={itemsOf(d)} />
                      <span className="flex items-baseline justify-between gap-1 py-2 px-0.5">
                        <span className="font-display italic text-[15px] leading-none">{relativeDay(d.date, today)} {Number(d.date.slice(8))}/{Number(d.date.slice(5, 7))}</span>
                        {r && <span className="stamp text-[11.5px] px-1 py-0" style={{ color: RATING_STYLE[r].color, rotate: `${RATING_STYLE[r].rot}deg` }}>{RATING_STYLE[r].label}</span>}
                      </span>
                    </button>
                    {d.entry?.note && <p className="mt-2 text-[13px] leading-snug text-ink-soft line-clamp-2 font-display italic">{d.entry.note}</p>}
                    {!d.entry && <p className="mt-2 label text-[9px] text-muted">Utan betyg</p>}
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
        {older > 0 && (
          <button onClick={() => setShowAll(true)} className="mt-10 w-full label py-3 border border-dashed border-ink hover:bg-ink hover:text-paper">Visa {older} äldre dagar</button>
        )}
      </section>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing ? `${relativeDay(editing.date, today)}, ${longDate(editing.date)}` : ''} wide>
        {editing && <EntryEditor key={editing.date} date={editing.date} today={today} record={byDate.get(editing.date) ?? null}
          yesterday={byDate.get(addDays(editing.date, -1)) ?? null} items={items} outfits={outfits} initialItemIds={editing.initialItemIds}
          onDone={() => { setEditing(null); if (location.hash.includes('?')) history.replaceState(null, '', '#/dagbok') }} />}
      </Sheet>
    </div>
  )
}

function QuickFill({ title, sub, items, onClick }: { title: string; sub: string; items: Item[]; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-4 p-2 pr-4 bg-card rounded-2xl border border-kraft-dark/40 hover:border-ink transition-colors text-left">
      <span className="w-16 shrink-0 bg-paper-2"><OutfitCollage items={items} showNumbers={false} /></span>
      <span className="min-w-0">
        <span className="block font-display text-xl leading-tight">{title}</span>
        <span className="block text-[13px] text-ink-soft leading-snug line-clamp-2">{sub}</span>
      </span>
      <span className="ml-auto label text-[10px] shrink-0">Använd</span>
    </button>
  )
}
