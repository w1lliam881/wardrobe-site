import { useState } from 'react'
import { deleteOutfit } from '../../db/repo'
import { liveItemsOf, outfitValue } from '../../lib/outfits'
import { formatCatalogNo, formatSEK } from '../../lib/format'
import { type Item, type Outfit } from '../../lib/types'
import { ItemImage } from '../wardrobe/ItemImage'
import { OutfitPicture } from './OutfitPicture'

export function OutfitDetail({ outfit, items, onEdit, onDeleted }: { outfit: Outfit; items: Item[]; onEdit: () => void; onDeleted: () => void }) {
  const live = liveItemsOf(outfit, items)
  const missing = outfit.itemIds.length - live.length
  const [confirm, setConfirm] = useState(false)

  return (
    <div className="md:grid md:grid-cols-[1.1fr_1fr]">
      <div className="p-5 md:p-8">
        <OutfitPicture photoId={outfit.photoId} items={live} size="full" className="max-w-[340px] md:max-w-none mx-auto" />
      </div>
      <div className="p-6 md:p-8">
        <div className="flex gap-2 items-center">
          {outfit.occasion && <span className="stamp text-[11.5px]">{outfit.occasion}</span>}
          <span className="label text-muted">{outfit.seasons.length ? outfit.seasons.join(' · ') : 'Året runt'}</span>
        </div>
        <h2 className="font-display text-[28px] md:text-[34px] leading-[1.08] mt-2">{outfit.name || 'Namnlös look'}</h2>

        <p className="mt-3 text-[14.5px] text-ink-soft tabular-nums">{live.length} plagg · värde {formatSEK(outfitValue(outfit, items))}</p>

        <ul className="mt-6 divide-y divide-kraft-dark/60">
          {live.map(i => (
            <li key={i.id} className="flex items-center gap-3 py-2">
              <span className="h-12 w-12 shrink-0 p-1 rounded-md bg-kraft/70"><ItemImage item={i} size="thumb" className="h-full w-full" /></span>
              <span className="min-w-0 flex-1">
                <span className="block label text-[9px] text-muted">{formatCatalogNo(i.catalogNo)} · {i.brand}</span>
                <span className="block font-display text-lg leading-tight truncate">{i.model}</span>
              </span>
              <span className="label text-[9px] text-ink-soft">{i.category}</span>
            </li>
          ))}
        </ul>
        {missing > 0 && <p className="mt-2 text-sm text-muted">{missing} plagg har tagits bort ur garderoben.</p>}
        {outfit.notes && <p className="mt-5 text-[15.5px] leading-relaxed text-ink-soft border-l border-kraft-dark pl-3">{outfit.notes}</p>}

        <div className="mt-8 flex gap-3">
          <button onClick={onEdit} className="flex-1 rounded-full py-3 border border-kraft-dark text-[15px] hover:border-ink">Redigera</button>
          {!confirm
            ? <button onClick={() => setConfirm(true)} className="label px-4 py-3 text-muted hover:text-stamp">Ta bort</button>
            : <button onClick={async () => { await deleteOutfit(outfit.id); onDeleted() }} className="label px-4 py-3 bg-stamp text-paper rounded-full">Bekräfta borttagning</button>}
        </div>
      </div>
    </div>
  )
}
