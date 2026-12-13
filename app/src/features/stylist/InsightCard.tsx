import type { Insight, InsightKind } from '../../lib/stylist/analysis'
import type { Item } from '../../lib/types'
import { ItemImage } from '../wardrobe/ItemImage'

const LOOK: Record<InsightKind, { label: string; tab: string; ink: string }> = {
  missing: { label: 'Saknas', tab: '#f2d8c1', ink: '#b8560f' },
  season: { label: 'Säsong', tab: '#cad5e2', ink: '#4a6685' },
  sleeping: { label: 'Sover', tab: '#e4e3dc', ink: '#5c5b55' },
  duplicate: { label: 'Dubblett', tab: '#ecebd6', ink: '#77744c' },
  palette: { label: 'Färg', tab: '#d3e2d9', ink: '#004a2b' },
  cpw: { label: 'Ekonomi', tab: '#e2d4c6', ink: '#77492b' },
  favorite: { label: 'Favorit', tab: '#cae2d1', ink: '#3a7a52' },
}

export function InsightCard({ insight, items }: { insight: Insight; items: Item[] }) {
  const look = LOOK[insight.kind]
  const related = insight.itemIds.map(id => items.find(i => i.id === id)).filter((i): i is Item => !!i)
  return (
    <article className="relative">
      <div className="relative bg-card rounded-3xl p-5 h-full shadow-[var(--lift)]">
        <span className="tone stamp text-[12px] inline-block mb-3" style={{ '--tone-l': look.ink, '--tone-d': look.tab } as React.CSSProperties}>{look.label}</span>
        <h3 className="font-display text-xl leading-tight">{insight.title}</h3>
        <p className="mt-1.5 text-[14px] text-ink-soft leading-snug">{insight.body}</p>
        {related.length > 0 && (
          <div className="mt-3 flex gap-1.5 flex-wrap">
            {related.slice(0, 6).map(i => (
              <span key={i.id} title={`${i.brand} ${i.model}`} className="h-11 w-11 p-1 bg-paper-2 rounded-xl"><ItemImage item={i} size="thumb" className="h-full w-full" /></span>
            ))}
            {related.length > 6 && <span className="h-11 w-11 grid place-items-center label text-[9px] text-muted border border-dashed border-ink/20">+{related.length - 6}</span>}
          </div>
        )}
      </div>
    </article>
  )
}
