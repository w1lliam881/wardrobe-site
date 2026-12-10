import { useState } from 'react'
import { CATEGORIES, CATEGORY_COLORS, type Category, type Item } from '../lib/types'
import { ItemImage } from '../features/wardrobe/ItemImage'
import { Chip } from '../features/wardrobe/Toolbar'

/** Grid of the wardrobe's items with category filter; tap to select. */
export function ItemPicker({ items, selected, onToggle, maxH = 'max-h-[46dvh] md:max-h-[340px]' }: { items: Item[]; selected: string[]; onToggle: (id: string) => void; maxH?: string }) {
  const [cat, setCat] = useState<Category | null>(null)
  const live = items.filter(i => i.deletedAt === null).sort((a, b) => a.catalogNo - b.catalogNo)
  const visible = cat ? live.filter(i => i.category === cat) : live
  if (live.length === 0) return <p className="mt-2 text-ink-soft">Garderoben är tom. Lägg till plagg under <a href="#/" className="underline">Garderob</a> först.</p>
  return (
    <div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap">
        <Chip active={cat === null} onClick={() => setCat(null)}>Alla</Chip>
        {CATEGORIES.filter(c => live.some(i => i.category === c)).map(c =>
          <Chip key={c} color={CATEGORY_COLORS[c]} active={cat === c} onClick={() => setCat(cat === c ? null : c)}>{c}</Chip>)}
      </div>
      <ul className={`mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2 overflow-y-auto pr-1 ${maxH}`}>
        {visible.map(i => {
          const on = selected.includes(i.id)
          return (
            <li key={i.id}>
              <button type="button" aria-pressed={on} onClick={() => onToggle(i.id)} aria-label={`${i.brand} ${i.model}`}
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
    </div>
  )
}
