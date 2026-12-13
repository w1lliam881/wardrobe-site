import { type Item } from '../../lib/types'
import { formatSEK } from '../../lib/format'
import { ItemImage } from './ItemImage'

/** A product tile, shop-grid style: picture on a quiet ground, then brand, name, size and price. */
export function ItemCard({ item, looks, onOpen }: { item: Item; looks: number; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="group block w-full text-left">
      <div className="relative aspect-[4/5] rounded-lg bg-kraft/70 grid place-items-center overflow-hidden">
        <ItemImage item={item} size="thumb" className="h-[80%] w-[80%] transition-transform duration-500 group-hover:scale-[1.04]" />
        {item.size && <span className="absolute top-2.5 right-2.5 text-[12px] text-ink-soft tabular-nums">{item.size}</span>}
      </div>
      <div className="mt-2.5 px-0.5">
        <div className="text-[12.5px] uppercase tracking-[.06em] text-muted truncate">{item.brand || 'Okänt märke'}</div>
        <div className="mt-0.5 text-[15px] font-medium leading-snug line-clamp-2">{item.model}</div>
        <div className="mt-1 flex justify-between gap-2 text-[13.5px] text-ink-soft tabular-nums">
          <span>{formatSEK(item.purchasePrice)}</span>
          {looks > 0 && <span className="text-muted">{looks === 1 ? 'I 1 look' : `I ${looks} looks`}</span>}
        </div>
      </div>
    </button>
  )
}
