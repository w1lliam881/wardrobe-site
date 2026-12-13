import { outfitValue, liveItemsOf } from '../../lib/outfits'
import { formatSEK } from '../../lib/format'
import type { Item, Outfit } from '../../lib/types'
import { OutfitPicture } from './OutfitPicture'

export function OutfitCard({ outfit, items, onOpen }: { outfit: Outfit; items: Item[]; index?: number; onOpen: () => void }) {
  const live = liveItemsOf(outfit, items)
  return (
    <button onClick={onOpen} className="group block w-full text-left">
      <OutfitPicture photoId={outfit.photoId} items={live} className="transition-opacity group-hover:opacity-90" />
      <div className="mt-2.5 px-0.5">
        <div className="text-[12.5px] uppercase tracking-[.06em] text-muted">{[outfit.occasion, outfit.seasons.length ? outfit.seasons.join(', ') : 'Året runt'].filter(Boolean).join(' · ')}</div>
        <div className="mt-0.5 text-[15.5px] font-medium leading-snug">{outfit.name || 'Namnlös look'}</div>
        <div className="mt-1 flex justify-between text-[13.5px] text-ink-soft tabular-nums"><span>{live.length} plagg</span><span>{formatSEK(outfitValue(outfit, items))}</span></div>
      </div>
    </button>
  )
}
