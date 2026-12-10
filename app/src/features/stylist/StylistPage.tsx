import { useMemo, useState } from 'react'
import { useEntries, useItems, useOutfits, useWearLogs } from '../../db/repo'
import { dayRecords } from '../../lib/diary'
import { learnTaste } from '../../lib/stylist/taste'
import { localDate } from '../../lib/format'
import { analyzeWardrobe } from '../../lib/stylist/analysis'
import { currentSeason, suggestOutfits } from '../../lib/stylist/engine'
import { CATEGORY_COLORS, OCCASIONS, SEASONS, type Occasion, type Season } from '../../lib/types'
import { Sheet } from '../../ui/Sheet'
import { OutfitBuilder } from '../studio/OutfitBuilder'
import { ItemImage } from '../wardrobe/ItemImage'
import { Chip } from '../wardrobe/Toolbar'
import { InsightCard } from './InsightCard'
import { SuggestionCard } from './SuggestionCard'

/** Swipeable row on phones, grid from tablet width up. */
function Carousel({ children }: { children: React.ReactNode[] }) {
  return (
    <div className="mt-5 flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-5 px-5 pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-7 sm:overflow-visible sm:mx-0 sm:px-0">
      {children.map((c, i) => <div key={i} className="shrink-0 w-[80%] snap-center sm:w-auto flex">{c}</div>)}
    </div>
  )
}

export function StylistPage({ focusItemId }: { focusItemId: string | null }) {
  const items = useItems() ?? []
  const outfits = useOutfits() ?? []
  const wearLogs = useWearLogs()
  const entries = useEntries()
  const taste = useMemo(() => learnTaste(dayRecords(entries, wearLogs)), [entries, wearLogs])
  const rated = entries.filter(e => e.rating).length
  const today = localDate()
  const [occasion, setOccasion] = useState<Occasion | null>(null)
  const [season, setSeason] = useState<Season>(currentSeason(today))
  const [seed, setSeed] = useState<number | undefined>(undefined)
  const [focus, setFocus] = useState<string | null>(focusItemId)
  const [saving, setSaving] = useState<string[] | null>(null)

  const live = items.filter(i => i.deletedAt === null)
  const engineBase = { items, wearLogs, outfits, occasion, season, today, taste }
  const suggestions = useMemo(() => suggestOutfits({ ...engineBase, seed }), [items, wearLogs, outfits, occasion, season, seed, today, taste])
  const focused = useMemo(() => (focus ? suggestOutfits({ ...engineBase, mustInclude: focus, limit: 3 }) : []), [items, wearLogs, outfits, occasion, season, focus, today, taste])
  const insights = useMemo(() => analyzeWardrobe({ items, wearLogs, today }), [items, wearLogs, today])
  const focusItem = live.find(i => i.id === focus)

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <header className="pt-[max(env(safe-area-inset-top),1.25rem)] md:pt-10 pb-6">
        <div className="flex justify-between label text-muted">
          <span>Arkivet · Avd. 04</span>
          <span className="hidden sm:inline">Stilmotor · räknar bara på dina plagg</span>
          <span>{season} {today.slice(0, 4)}</span>
        </div>
        <div className="mt-5 md:mt-8 flex flex-wrap items-end gap-x-4 gap-y-2 md:gap-8">
          <h1 className="font-display text-[clamp(3.2rem,12vw,8.5rem)] leading-[.82] tracking-[-0.035em]">
            Sty<span className="italic font-light text-stamp">listen</span>
          </h1>
          <span className="stamp text-[11px] md:text-sm rotate-[6deg] mb-2 md:mb-5 px-2 py-1 whitespace-nowrap">Offline</span>
        </div>
        <p className="mt-5 border-t-2 border-ink pt-3 max-w-2xl font-display italic text-lg text-ink-soft leading-snug">
          En stilmotor som bara känner till det du äger och det du loggat i dagboken. Allt räknas ut här i telefonen – inget skickas någonstans.
        </p>
      </header>

      {live.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-display text-3xl italic">Inget att styla än.</p>
          <p className="mt-2 text-ink-soft">Lägg in några plagg i garderoben, så sätter motorn igång.</p>
          <a href="#/" className="inline-block mt-6 label px-5 py-3 bg-ink text-paper">Till garderoben</a>
        </div>
      ) : (<>
        <section>
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <h2 className="font-display text-3xl md:text-4xl">Dagens förslag</h2>
              <p className="mt-1 text-[14px] text-ink-soft">
                {rated > 0 ? <>Har lärt sig av {rated} betygsatta {rated === 1 ? 'dag' : 'dagar'} i <a href="#/dagbok" className="underline decoration-stamp underline-offset-2">dagboken</a>.</>
                  : <>Betygsätt dina dagar i <a href="#/dagbok" className="underline decoration-stamp underline-offset-2">dagboken</a> så blir förslagen mer dina.</>}
              </p>
            </div>
            <button onClick={() => setSeed(s => (s ?? 0) + 1)} className="label px-4 py-2 border border-ink rounded-full hover:bg-ink hover:text-paper">Nya förslag ↻</button>
          </div>
          <div className="mt-3 space-y-2">
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 items-center">
              <span className="label text-muted shrink-0 w-16">Tillfälle</span>
              <Chip active={occasion === null} onClick={() => setOccasion(null)}>Vilket som</Chip>
              {OCCASIONS.map(o => <Chip key={o} active={occasion === o} onClick={() => setOccasion(occasion === o ? null : o)}>{o}</Chip>)}
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 items-center">
              <span className="label text-muted shrink-0 w-16">Säsong</span>
              {SEASONS.map(s => <Chip key={s} active={season === s} onClick={() => setSeason(s)}>{s}</Chip>)}
            </div>
          </div>
          {suggestions.length === 0
            ? <p className="mt-6 text-ink-soft">Motorn behöver minst en överdel och en underdel för att föreslå outfits.</p>
            : (
              <Carousel>{suggestions.map((s, i) => <SuggestionCard key={s.itemIds.join()} s={s} items={items} index={i} onSave={setSaving} />)}</Carousel>
            )}
        </section>

        <section className="mt-14">
          <h2 className="font-display text-3xl md:text-4xl">Styla ett plagg</h2>
          <p className="mt-1 text-ink-soft">Välj ett plagg – motorn letar upp vad det funkar bäst med.</p>
          <ul className="mt-4 flex gap-2.5 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 pb-2">
            {live.map(i => (
              <li key={i.id} className="shrink-0">
                <button onClick={() => setFocus(focus === i.id ? null : i.id)} aria-pressed={focus === i.id}
                  className={`relative w-20 h-24 p-1.5 border-[1.5px] transition-all ${focus === i.id ? 'border-ink -translate-y-1' : 'border-transparent'}`}
                  style={{ background: CATEGORY_COLORS[i.category].tag }}>
                  <ItemImage item={i} size="thumb" className="h-full w-full" />
                  <span className="absolute bottom-0 inset-x-0 bg-paper/85 label text-[8px] truncate px-1 py-0.5">{i.model || i.brand}</span>
                </button>
              </li>
            ))}
          </ul>
          {focusItem && (
            focused.length === 0
              ? <p className="mt-4 text-ink-soft">Hittar inga kompletta outfits med {focusItem.model} ännu – det saknas plagg att kombinera med.</p>
              : (
                <div className="mt-4">
                  <p className="label text-muted">Tre sätt att bära {focusItem.model}</p>
                  <Carousel>{focused.map((s, i) => <SuggestionCard key={s.itemIds.join()} s={s} items={items} index={i} onSave={setSaving} />)}</Carousel>
                </div>
              )
          )}
        </section>

        <section className="mt-14">
          <h2 className="font-display text-3xl md:text-4xl">Garderobsanalys</h2>
          <p className="mt-1 text-ink-soft">Luckor, dubbletter och plagg som sover.</p>
          {insights.length === 0
            ? <p className="mt-4 text-ink-soft">Inget att anmärka på just nu.</p>
            : <div className="mt-5 grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">{insights.map(ins => <InsightCard key={ins.kind + ins.title} insight={ins} items={items} />)}</div>}
        </section>
      </>)}

      <Sheet open={saving !== null} onClose={() => setSaving(null)} title="Spara förslaget som look" wide>
        {saving && <OutfitBuilder items={items} initialItemIds={saving} onDone={() => { setSaving(null); location.hash = '#/studio' }} />}
      </Sheet>
    </div>
  )
}
