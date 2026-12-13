import { useState } from 'react'
import { deleteItem, useOutfits } from '../../db/repo'
import { formatCatalogNo, formatDate, formatSEK } from '../../lib/format'
import { type Item } from '../../lib/types'
import { ItemImage } from './ItemImage'

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-baseline py-1.5">
      <span className="label text-muted">{k}</span>
      <span className="dotted-leader" />
      <span className="text-[15px] text-right">{v}</span>
    </div>
  )
}

export function ItemDetail({ item, onEdit, onDeleted }: { item: Item; onEdit: () => void; onDeleted: () => void }) {
  const looks = (useOutfits() ?? []).filter(o => o.deletedAt === null && o.itemIds.includes(item.id))
  const [confirm, setConfirm] = useState(false)

  return (
    <div className="md:grid md:grid-cols-[1.1fr_1fr]">
      <div className="relative bg-kraft/70 p-6 md:p-10 flex items-center justify-center min-h-[260px] md:min-h-[340px]">
        <span className="absolute top-4 left-5 text-[12.5px] text-muted">{formatCatalogNo(item.catalogNo)}</span>
        <ItemImage item={item} size="full" className="w-full max-w-[220px] md:max-w-[320px] max-h-[34dvh] md:max-h-[52dvh]" />
      </div>
      <div className="p-6 md:p-8">
        <div className="text-[12.5px] uppercase tracking-[.06em] text-muted">{item.brand}</div>
        <h2 className="font-display text-[28px] md:text-[34px] leading-[1.08] mt-1">{item.model}</h2>
        <div className="flex flex-wrap gap-1.5 mt-3">
          <span className="stamp text-[12px] !text-ink-soft">{item.category}</span>
          {item.tags.map(t => <span key={t} className="label text-[10px] px-2 py-0.5 border border-kraft-dark rounded-full text-ink-soft">#{t}</span>)}
        </div>

        <p className="mt-5 text-[22px] tabular-nums">{formatSEK(item.purchasePrice)}</p>

        <div className="mt-6">
          <Row k="Storlek" v={item.size || '–'} />
          <Row k="Färg" v={item.colors.join(', ') || '–'} />
          <Row k="Passform" v={item.fit ?? '–'} />
          <Row k="Skick" v={item.condition ?? '–'} />
          <Row k="Inköpspris" v={formatSEK(item.purchasePrice)} />
          <Row k="Andrahandsvärde" v={formatSEK(item.resaleValue)} />
          <Row k="Med i looks" v={looks.length ? looks.map(o => o.name || 'Namnlös look').join(', ') : 'Inga än'} />
          <Row k="Inköpt" v={formatDate(item.purchaseDate)} />
        </div>
        {item.notes && <p className="mt-5 text-[15.5px] leading-relaxed text-ink-soft border-l border-kraft-dark pl-3">{item.notes}</p>}

        <a href={`#/stylist?item=${item.id}`} className="mt-6 block text-center rounded-full py-3.5 bg-ink text-paper text-[15px] font-medium hover:opacity-90">Styla det här plagget</a>

        <div className="mt-4 flex gap-3">
          <button onClick={onEdit} className="flex-1 rounded-full py-3 border border-kraft-dark text-[15px] hover:border-ink">Redigera</button>
          {!confirm
            ? <button onClick={() => setConfirm(true)} className="label px-4 py-3 text-muted hover:text-stamp">Ta bort</button>
            : <button onClick={async () => { await deleteItem(item.id); onDeleted() }} className="label px-4 py-3 bg-stamp text-paper rounded-full">Bekräfta borttagning</button>}
        </div>
      </div>
    </div>
  )
}
