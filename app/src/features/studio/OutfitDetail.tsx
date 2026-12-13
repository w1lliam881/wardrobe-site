import { useState } from 'react'
import { deleteOutfit, logOutfitWear, undoOutfitWear, useWearLogs } from '../../db/repo'
import { liveItemsOf, outfitValue } from '../../lib/outfits'
import { formatCatalogNo, formatSEK, localDate } from '../../lib/format'
import { CATEGORY_COLORS, type Item, type Outfit } from '../../lib/types'
import { ItemImage } from '../wardrobe/ItemImage'
import { OutfitCollage } from './OutfitCollage'

export function OutfitDetail({ outfit, items, onEdit, onDeleted }: { outfit: Outfit; items: Item[]; onEdit: () => void; onDeleted: () => void }) {
  const live = liveItemsOf(outfit, items)
  const missing = outfit.itemIds.length - live.length
  const logs = useWearLogs().filter(l => l.outfitId === outfit.id)
  const today = localDate()
  const wornToday = logs.some(l => l.date === today)
  const timesWorn = new Set(logs.map(l => l.date)).size
  const [confirm, setConfirm] = useState(false)

  return (
    <div className="md:grid md:grid-cols-[1.1fr_1fr]">
      <div className="relative p-5 md:p-8 bg-paper-2/70 md:border-r border-kraft-dark/50">
        <OutfitCollage items={live} className="bg-card rounded-2xl border border-kraft-dark/40 max-w-[300px] md:max-w-none mx-auto" />
        {wornToday && <span className="stamp stamp-hit absolute bottom-8 right-8 text-sm px-3 py-1.5 bg-paper/40">Buren idag</span>}
      </div>
      <div className="p-6 md:p-8">
        <div className="flex gap-2 items-center">
          {outfit.occasion && <span className="stamp text-[11.5px]">{outfit.occasion}</span>}
          <span className="label text-muted">{outfit.seasons.length ? outfit.seasons.join(' · ') : 'Året runt'}</span>
        </div>
        <h2 className="font-display text-3xl md:text-4xl leading-[1.05] mt-2">{outfit.name || 'Namnlös look'}</h2>

        <div className="mt-5 grid grid-cols-3 border-y border-kraft-dark divide-x divide-kraft-dark text-center">
          <div className="py-3"><div className="font-display text-2xl">{live.length}</div><div className="label text-[9px] text-muted">plagg</div></div>
          <div className="py-3"><div className="font-display text-2xl">{timesWorn}</div><div className="label text-[9px] text-muted">gånger buren</div></div>
          <div className="py-3"><div className="font-display text-2xl">{formatSEK(outfitValue(outfit, items))}</div><div className="label text-[9px] text-muted">värde</div></div>
        </div>

        <button onClick={() => (wornToday ? undoOutfitWear(outfit) : logOutfitWear(outfit, live.map(i => i.id)))}
          className={`mt-4 w-full py-4 rounded-full text-[15px] font-semibold border-2 transition-all active:scale-[.98] ${wornToday ? 'border-stamp text-stamp' : 'border-ink bg-ink text-paper hover:bg-stamp hover:border-stamp'}`}>
          {wornToday ? 'Ångra – inte buren idag' : 'Bar den här idag  ✓'}
        </button>
        <p className="mt-1.5 label text-[9px] text-muted text-center">Loggar alla plagg i looken</p>

        <ul className="mt-6 divide-y divide-dashed divide-ink/15">
          {live.map(i => (
            <li key={i.id} className="flex items-center gap-3 py-2">
              <span className="h-12 w-12 shrink-0 p-1" style={{ background: CATEGORY_COLORS[i.category].tag }}><ItemImage item={i} size="thumb" className="h-full w-full" /></span>
              <span className="min-w-0 flex-1">
                <span className="block label text-[9px] text-muted">{formatCatalogNo(i.catalogNo)} · {i.brand}</span>
                <span className="block font-display text-lg leading-tight truncate">{i.model}</span>
              </span>
              <span className="label text-[9px] text-ink-soft">{i.category}</span>
            </li>
          ))}
        </ul>
        {missing > 0 && <p className="mt-2 text-sm text-muted">{missing} plagg har tagits bort ur garderoben.</p>}
        {outfit.notes && <p className="mt-5 font-display italic text-lg leading-snug text-ink-soft border-l-2 border-stamp pl-3">”{outfit.notes}”</p>}

        <div className="mt-8 flex gap-3">
          <button onClick={onEdit} className="flex-1 label py-3 border border-ink hover:bg-ink hover:text-paper">Redigera</button>
          {!confirm
            ? <button onClick={() => setConfirm(true)} className="label px-4 py-3 text-muted hover:text-stamp">Ta bort</button>
            : <button onClick={async () => { await deleteOutfit(outfit.id); onDeleted() }} className="label px-4 py-3 bg-stamp text-paper rounded-full">Bekräfta borttagning</button>}
        </div>
      </div>
    </div>
  )
}
