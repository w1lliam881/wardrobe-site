import { formatSEK } from '../../lib/format'
import type { Suggestion } from '../../lib/stylist/engine'
import type { Item } from '../../lib/types'
import { OutfitCollage } from '../studio/OutfitCollage'

export function SuggestionCard({ s, items, index, onSave }: { s: Suggestion; items: Item[]; index: number; onSave: (ids: string[]) => void }) {
  const combo = s.itemIds.map(id => items.find(i => i.id === id)!).filter(Boolean)
  const value = combo.reduce((sum, i) => sum + (i.purchasePrice ?? 0), 0)
  const match = Math.round(s.harmony * 100)
  return (
    <article className="w-full flex flex-col">
      <div className="flex justify-between items-baseline px-0.5 text-[13px] text-muted">
        <span>Förslag {String.fromCharCode(65 + index)}</span>
        <span>{formatSEK(value)}</span>
      </div>
      <div className="relative">
        <OutfitCollage items={combo} showNumbers={false} className="mt-2 rounded-lg bg-kraft/70" />
      </div>
      <div className="px-0.5 pt-3">
        <div className="flex items-center gap-2">
          <span className="label text-[9px] text-muted shrink-0">Färgmatch</span>
          <span className="flex-1 h-1.5 bg-kraft/60 rounded-full overflow-hidden"><span className="block h-full bg-[var(--v-kop)]" style={{ width: `${match}%` }} /></span>
          <span className="label text-[9px] text-ink-soft">{match}%</span>
        </div>
        <ul className="mt-3 space-y-1.5">
          {s.reasons.map(r => (
            <li key={r} className="flex gap-2 text-[14px] leading-snug text-ink-soft"><span className="text-muted mt-[1px]">–</span><span>{r}</span></li>
          ))}
        </ul>
      </div>
      <div className="mt-auto pt-4 flex gap-2">
        {s.savedAs
          ? <a href="#/studio" className="flex-1 text-center rounded-full py-2.5 border border-kraft-dark text-[14px] text-ink-soft">Sparad bland looks</a>
          : <button onClick={() => onSave(s.itemIds)} className="flex-1 rounded-full py-2.5 bg-ink text-paper font-medium text-[14px] hover:opacity-90">Spara som look</button>}
      </div>
    </article>
  )
}
