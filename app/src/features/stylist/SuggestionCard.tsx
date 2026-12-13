import { useState } from 'react'
import { logWear } from '../../db/repo'
import { formatSEK } from '../../lib/format'
import type { Suggestion } from '../../lib/stylist/engine'
import type { Item } from '../../lib/types'
import { OutfitCollage } from '../studio/OutfitCollage'

export function SuggestionCard({ s, items, index, onSave }: { s: Suggestion; items: Item[]; index: number; onSave: (ids: string[]) => void }) {
  const combo = s.itemIds.map(id => items.find(i => i.id === id)!).filter(Boolean)
  const value = combo.reduce((sum, i) => sum + (i.purchasePrice ?? 0), 0)
  const [worn, setWorn] = useState(false)
  const match = Math.round(s.harmony * 100)
  return (
    <article className="w-full bg-card rounded-2xl border border-kraft-dark/40 shadow-[var(--lift)] flex flex-col">
      <div className="flex justify-between items-baseline px-4 pt-3 label text-[9px] text-muted">
        <span>Förslag {String.fromCharCode(65 + index)}</span>
        <span>{formatSEK(value)}</span>
      </div>
      <div className="relative">
        <OutfitCollage items={combo} showNumbers={false} className="mx-3 mt-2 bg-paper-2/70" />
        {worn && <span className="stamp stamp-hit absolute bottom-4 right-6 text-xs px-2 py-1 bg-paper/40">Buren idag</span>}
      </div>
      <div className="px-4 pt-3">
        <div className="flex items-center gap-2">
          <span className="label text-[9px] text-muted shrink-0">Färgmatch</span>
          <span className="flex-1 h-1.5 bg-kraft/60 rounded-full overflow-hidden"><span className="block h-full bg-[var(--v-kop)]" style={{ width: `${match}%` }} /></span>
          <span className="label text-[9px] text-ink-soft">{match}%</span>
        </div>
        <ul className="mt-3 space-y-1.5">
          {s.reasons.map(r => (
            <li key={r} className="flex gap-2 text-[14px] leading-snug text-ink-soft"><span className="text-stamp mt-[1px]">—</span><span>{r}</span></li>
          ))}
        </ul>
      </div>
      <div className="mt-auto p-4 pt-4 flex gap-2">
        {s.savedAs
          ? <a href="#/studio" className="flex-1 text-center label py-2.5 border border-ink/30 text-ink-soft">Finns i Studion</a>
          : <button onClick={() => onSave(s.itemIds)} className="flex-1 rounded-full py-2.5 bg-brass text-paper font-semibold text-[14px] hover:brightness-105">Spara som look</button>}
        <button disabled={worn} onClick={async () => { for (const id of s.itemIds) await logWear(id); setWorn(true) }}
          className="label px-3 py-2.5 border border-ink hover:bg-ink hover:text-paper disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink rounded-full">Bar idag</button>
      </div>
    </article>
  )
}
