import { CATEGORY_COLORS, type Item } from '../../lib/types'
import { formatCatalogNo, formatSEK } from '../../lib/format'
import { ItemImage } from './ItemImage'

const TILTS = ['-1.4deg', '0.9deg', '-0.5deg', '1.6deg', '-1deg', '0.4deg']

export function ItemCard({ item, index, wears, onOpen }: { item: Item; index: number; wears: number; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="tag-wrap relative block w-full text-left pt-5 group" style={{ ['--tilt' as string]: TILTS[index % TILTS.length], ['--tag' as string]: CATEGORY_COLORS[item.category].tag }}>
      {/* string */}
      <svg className="text-muted absolute left-1/2 -top-1 -translate-x-1/2 h-8 w-10 overflow-visible" viewBox="0 0 40 32" aria-hidden>
        <path d="M20 30 C 14 18, 26 10, 20 0" fill="none" stroke="currentColor" strokeWidth="1.3" />
      </svg>
      <div className="tag-card relative px-3 pb-3 pt-6">
        <span className="absolute left-1/2 top-2.5 -translate-x-1/2 h-3 w-3 rounded-full bg-paper border border-kraft-dark shadow-[inset_0_1px_2px_rgb(0_0_0/.25)]" />
        <div className="flex justify-between items-start">
          <span className="label text-ink-soft">{formatCatalogNo(item.catalogNo)}</span>
          <span className="label text-ink-soft">{item.size}</span>
        </div>
        <div className="relative my-2 aspect-[4/5] bg-paper/85 rounded-xl flex items-center justify-center overflow-hidden">
          <ItemImage item={item} size="thumb" className="h-[86%] w-[86%] transition-transform duration-500 group-hover:scale-[1.04]" />
          <span className="stamp absolute bottom-2 right-2 text-[11px] bg-paper/60" style={{ color: CATEGORY_COLORS[item.category].deep }}>{item.category}</span>
        </div>
        <div className="label text-ink-soft truncate">{item.brand}</div>
        <div className="font-display font-semibold text-[17px] leading-tight mt-0.5 line-clamp-2 min-h-[2.4em]">{item.model}</div>
        <div className="mt-2 pt-2 border-t border-dashed border-ink/25 flex justify-between label text-[9.5px] text-ink-soft">
          <span>{formatSEK(item.purchasePrice)}</span>
          <span>{wears}× buren</span>
        </div>
      </div>
    </button>
  )
}
