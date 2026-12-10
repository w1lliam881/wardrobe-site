import type { DayRecord } from '../../lib/diary'
import { weekOf } from '../../lib/diary'
import type { Item } from '../../lib/types'
import { DayPicture } from './DayPicture'
import { RATING_STYLE } from './rating'

const DAY = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön']

function isoWeek(iso: string): number {
  const d = new Date(`${iso}T12:00:00Z`)
  const day = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - day + 3)
  const firstThu = new Date(Date.UTC(d.getUTCFullYear(), 0, 4))
  return 1 + Math.round(((d.getTime() - firstThu.getTime()) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7)
}

/** This week as a strip of film: one frame per day, empty frames for days not logged yet. */
export function FilmStrip({ today, days, items, onOpen }: { today: string; days: DayRecord[]; items: Item[]; onOpen: (date: string) => void }) {
  const week = weekOf(today)
  const byDate = new Map(days.map(d => [d.date, d]))
  const logged = week.filter(d => byDate.get(d)?.itemIds.length).length
  return (
    <section aria-label="Veckan" className="film -mx-5 md:mx-0 md:rounded-sm">
      <div className="flex justify-between edge-print px-1 -mt-3 mb-2">
        <span>Arkivet 400 · Vecka {isoWeek(today)}</span>
        <span>{logged}/7 exponerade</span>
      </div>
      <ol className="grid grid-flow-col auto-cols-[78px] sm:auto-cols-fr gap-2.5 overflow-x-auto no-scrollbar">
        {week.map((date, i) => {
          const rec = byDate.get(date)
          const future = date > today
          const has = !!rec?.itemIds.length
          const dayItems = has ? rec!.itemIds.map(id => items.find(x => x.id === id)).filter((x): x is Item => !!x) : []
          const rating = rec?.entry?.rating
          return (
            <li key={date}>
              <button disabled={future} onClick={() => onOpen(date)} aria-label={`${DAY[i]} ${Number(date.slice(8))}${has ? ', loggad' : ''}`}
                className={`group block w-full text-left ${future ? 'opacity-35' : ''}`}>
                <div className={`relative overflow-hidden rounded-[3px] ${date === today ? 'ring-2 ring-[#e98b3a] ring-offset-2 ring-offset-[#2b2926]' : ''}`}>
                  {has
                    ? <DayPicture photoId={rec!.entry?.photoId ?? null} items={dayItems} className="transition-transform duration-300 group-hover:scale-[1.03]" />
                    : <div className="aspect-[4/5] bg-[#3a3734] grid place-items-center">
                        <span className="font-display italic text-[#8a847b] text-lg">{future ? '' : '+'}</span>
                      </div>}
                  {rating && <span className="absolute bottom-1 left-1 right-1 text-center edge-print !text-[8px] bg-[#2b2926]/80 py-0.5" style={{ color: RATING_STYLE[rating].color === '#d9621a' ? '#e98b3a' : '#c9c5b8' }}>{RATING_STYLE[rating].label}</span>}
                </div>
                <div className="edge-print mt-1.5 flex justify-between"><span>{DAY[i]}</span><span>{Number(date.slice(8))}</span></div>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
