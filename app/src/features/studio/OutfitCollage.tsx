import type { CSSProperties } from 'react'
import { slotItems } from '../../lib/outfits'
import { formatCatalogNo } from '../../lib/format'
import type { Item, Slot } from '../../lib/types'
import { ItemImage } from '../wardrobe/ItemImage'

type Pos = { left: number; top: number; width: number; rot: number }

/** Flat-lay positions (percent of the page) for each slot, depending on whether there is an outer layer. */
function positions(hasOuter: boolean): Record<Slot, Pos> {
  return hasOuter
    ? { outer: { left: 3, top: 3, width: 52, rot: -5 }, top: { left: 46, top: 6, width: 44, rot: 4 },
        bottom: { left: 20, top: 38, width: 40, rot: -2 }, shoes: { left: 58, top: 60, width: 32, rot: 7 }, acc: { left: 66, top: 40, width: 28, rot: -9 } }
    : { outer: { left: 0, top: 0, width: 0, rot: 0 }, top: { left: 6, top: 4, width: 54, rot: -4 },
        bottom: { left: 40, top: 30, width: 44, rot: 3 }, shoes: { left: 8, top: 60, width: 34, rot: -6 }, acc: { left: 62, top: 4, width: 30, rot: 8 } }
}

export function OutfitCollage({ items, className = '', showNumbers = true }: { items: Item[]; className?: string; showNumbers?: boolean }) {
  const slots = slotItems(items)
  const pos = positions(slots.outer.length > 0)
  const order: Slot[] = ['acc', 'bottom', 'shoes', 'top', 'outer']
  let z = 1
  return (
    <div className={`relative aspect-[4/5] overflow-hidden ${className}`}>
      {items.length === 0 && (
        <div className="absolute inset-0 grid place-items-center text-center px-6">
          <p className="font-display italic text-xl text-muted">Välj plagg nedan –<br />looken växer fram här.</p>
        </div>
      )}
      {order.flatMap(slot => slots[slot].map((item, n) => {
        const p = pos[slot]
        const style: CSSProperties = {
          left: `${p.left + n * 7}%`, top: `${p.top + n * 6}%`, width: `${p.width - n * 4}%`,
          transform: `rotate(${p.rot + n * 5}deg)`, zIndex: z++,
        }
        return (
          <figure key={item.id} className="absolute fade-enter" style={style}>
            <ItemImage item={item} size="thumb" className="w-full h-auto drop-shadow-[0_6px_8px_rgb(40_40_30/.22)]" />
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 h-3.5 w-12 bg-[#f6efdc]/80 rotate-[-4deg] shadow-sm" aria-hidden />
            {showNumbers && <figcaption className="absolute -bottom-1 right-0 label text-[8px] text-ink-soft bg-paper/80 px-1">{formatCatalogNo(item.catalogNo)}</figcaption>}
          </figure>
        )
      }))}
    </div>
  )
}
