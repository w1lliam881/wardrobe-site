import { useMemo, useState } from 'react'
import { saveOutfit, type OutfitDraft } from '../../db/repo'
import { liveItemsOf, toggleItem } from '../../lib/outfits'
import { CATEGORIES, CATEGORY_COLORS, OCCASIONS, SEASONS, type Category, type Item, type Outfit } from '../../lib/types'
import { ItemImage } from '../wardrobe/ItemImage'
import { Chip } from '../wardrobe/Toolbar'
import { OutfitCollage } from './OutfitCollage'

const field = 'w-full bg-transparent border-b border-kraft-dark focus:border-ink outline-none py-1.5 text-[16px]'

export function OutfitBuilder({ outfit, items, initialItemIds = [], onDone }: { outfit?: Outfit; items: Item[]; initialItemIds?: string[]; onDone: (id: string) => void }) {
  const [d, setD] = useState<OutfitDraft>(outfit
    ? { id: outfit.id, name: outfit.name, itemIds: outfit.itemIds, occasion: outfit.occasion, seasons: outfit.seasons, notes: outfit.notes }
    : { name: '', itemIds: initialItemIds, occasion: null, seasons: [], notes: '' })
  const [cat, setCat] = useState<Category | null>(null)
  const [error, setError] = useState<string | null>(null)
  const live = useMemo(() => items.filter(i => i.deletedAt === null), [items])
  const selected = liveItemsOf({ ...(outfit ?? ({} as Outfit)), itemIds: d.itemIds }, items)
  const visible = cat ? live.filter(i => i.category === cat) : live

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (selected.length === 0) { setError('Välj minst ett plagg.'); return }
    onDone(await saveOutfit({ ...d, name: d.name.trim(), itemIds: selected.map(i => i.id) }))
  }

  return (
    <form onSubmit={submit} className="md:grid md:grid-cols-[1fr_1.15fr]">
      <div className="p-5 md:p-7 md:border-r border-kraft-dark/50 bg-paper-2/60">
        <div className="md:sticky md:top-16">
          <div className="label text-muted mb-2 flex justify-between"><span>Förhandsvisning</span><span>{selected.length} plagg</span></div>
          <OutfitCollage items={selected} className="bg-[#fbfbf8] border border-ink/10 mx-auto max-w-[260px] md:max-w-none" />
        </div>
      </div>

      <div className="p-5 md:p-7 space-y-6">
        <section>
          <div className="label text-muted mb-2">Välj plagg</div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap">
            <Chip active={cat === null} onClick={() => setCat(null)}>Alla</Chip>
            {CATEGORIES.filter(c => live.some(i => i.category === c)).map(c =>
              <Chip key={c} color={CATEGORY_COLORS[c]} active={cat === c} onClick={() => setCat(cat === c ? null : c)}>{c}</Chip>)}
          </div>
          {live.length === 0
            ? <p className="mt-4 text-ink-soft">Garderoben är tom. Lägg till plagg under <a href="#/" className="underline">Garderob</a> först.</p>
            : (
              <ul className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[46dvh] md:max-h-[340px] overflow-y-auto pr-1">
                {visible.map(i => {
                  const on = d.itemIds.includes(i.id)
                  return (
                    <li key={i.id}>
                      <button type="button" aria-pressed={on} onClick={() => setD({ ...d, itemIds: toggleItem(d.itemIds, i.id) })}
                        className={`relative w-full aspect-square p-1.5 border-[1.5px] transition-all ${on ? 'border-ink scale-[.96]' : 'border-transparent hover:border-kraft-dark'}`}
                        style={{ background: CATEGORY_COLORS[i.category].tag }}>
                        <ItemImage item={i} size="thumb" className="h-full w-full" />
                        <span className="absolute bottom-0 inset-x-0 bg-paper/85 label text-[8px] truncate px-1 py-0.5 text-ink-soft">{i.model || i.brand}</span>
                        {on && <span className="absolute top-1 right-1 h-5 w-5 rounded-full bg-stamp text-paper grid place-items-center text-[11px]">✓</span>}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
        </section>

        <label className="block"><span className="label text-muted">Namn på looken</span>
          <input className={field} value={d.name} onChange={e => setD({ ...d, name: e.target.value })} placeholder="t.ex. Söndagspromenad" />
        </label>

        <section>
          <div className="label text-muted mb-2">Tillfälle</div>
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map(o => <Chip key={o} active={d.occasion === o} onClick={() => setD({ ...d, occasion: d.occasion === o ? null : o })}>{o}</Chip>)}
          </div>
        </section>
        <section>
          <div className="label text-muted mb-2">Säsong <span className="normal-case tracking-normal">(ingen vald = året runt)</span></div>
          <div className="flex flex-wrap gap-2">
            {SEASONS.map(s => <Chip key={s} active={d.seasons.includes(s)} onClick={() => setD({ ...d, seasons: d.seasons.includes(s) ? d.seasons.filter(x => x !== s) : [...d.seasons, s] })}>{s}</Chip>)}
          </div>
        </section>
        <label className="block"><span className="label text-muted">Anteckningar</span>
          <textarea rows={2} className={`${field} resize-none`} value={d.notes} onChange={e => setD({ ...d, notes: e.target.value })} />
        </label>

        {error && <p role="alert" className="text-stamp text-sm">{error}</p>}
        <button className="w-full py-3.5 bg-ink text-paper label text-[12px] hover:bg-stamp">{outfit ? 'Spara ändringar' : 'Spara looken'}</button>
      </div>
    </form>
  )
}
