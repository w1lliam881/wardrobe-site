import { outfitValue, liveItemsOf } from '../../lib/outfits'
import { formatSEK } from '../../lib/format'
import type { Item, Outfit } from '../../lib/types'
import { OutfitCollage } from './OutfitCollage'

const TILTS = ['-0.8deg', '0.6deg', '-0.3deg', '1deg']

export function OutfitCard({ outfit, items, index, onOpen }: { outfit: Outfit; items: Item[]; index: number; onOpen: () => void }) {
  const live = liveItemsOf(outfit, items)
  return (
    <button onClick={onOpen} className="group block w-full text-left transition-transform duration-300 hover:-translate-y-1" style={{ transform: `rotate(${TILTS[index % TILTS.length]})` }}>
      <div className="bg-[#fbfbf8] border border-ink/10 p-3 shadow-[0_1px_0_rgb(0_0_0/.04),0_10px_24px_-12px_rgb(40_40_30/.35)]">
        <div className="flex justify-between gap-2 label text-[9px] text-muted">
          <span>Look No. {String(index + 1).padStart(2, '0')}</span>
          <span className="hidden sm:inline">{live.length} plagg</span>
        </div>
        <OutfitCollage items={live} showNumbers={false} className="mt-2 bg-paper-2/70" />
        <div className="mt-3 flex items-start justify-between gap-2">
          <h3 className="font-display text-[17px] md:text-xl leading-tight">{outfit.name || 'Namnlös look'}</h3>
          {outfit.occasion && <span className="stamp text-[8px] md:text-[9px] rotate-[4deg] shrink-0 mt-1">{outfit.occasion}</span>}
        </div>
        <div className="mt-2 pt-2 border-t border-dashed border-ink/20 flex justify-between label text-[9px] text-ink-soft">
          <span>{outfit.seasons.length ? outfit.seasons.join(' · ') : 'Året runt'}</span>
          <span>{formatSEK(outfitValue(outfit, items))}</span>
        </div>
      </div>
    </button>
  )
}
