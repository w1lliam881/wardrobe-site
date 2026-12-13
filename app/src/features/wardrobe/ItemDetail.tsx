import { useState } from 'react'
import { deleteItem, logWear, undoWear, useWearLogs } from '../../db/repo'
import { costPerWear } from '../../lib/wardrobe'
import { formatCatalogNo, formatDate, formatSEK, localDate } from '../../lib/format'
import { CATEGORY_COLORS, type Item } from '../../lib/types'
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
  const logs = useWearLogs().filter(l => l.itemId === item.id).sort((a, b) => b.date.localeCompare(a.date))
  const today = localDate()
  const wornToday = logs.some(l => l.date === today)
  const [confirm, setConfirm] = useState(false)
  const cpw = costPerWear(item, logs.length)

  return (
    <div className="md:grid md:grid-cols-[1.1fr_1fr]">
      <div style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${CATEGORY_COLORS[item.category].tag} 55%, #f6efe2), ${CATEGORY_COLORS[item.category].tag})` }} className="on-light relative border-b md:border-b-0 md:border-r border-kraft-dark/50 p-6 md:p-10 flex items-center justify-center min-h-[260px] md:min-h-[340px]">
        <span className="absolute top-4 left-5 label text-ink-soft">{formatCatalogNo(item.catalogNo)}</span>
        <ItemImage item={item} size="full" className="w-full max-w-[220px] md:max-w-[320px] max-h-[34dvh] md:max-h-[52dvh]" />
        {wornToday && <span key="worn" className="stamp stamp-hit absolute bottom-6 right-6 text-sm px-3 py-1.5 bg-paper/30">Buren idag</span>}
      </div>
      <div className="p-6 md:p-8">
        <div className="label text-ink-soft">{item.brand}</div>
        <h2 className="font-display text-3xl md:text-4xl leading-[1.05] mt-1">{item.model}</h2>
        <div className="flex flex-wrap gap-1.5 mt-3">
          <span className="stamp text-[11.5px]" style={{ color: CATEGORY_COLORS[item.category].deep }}>{item.category}</span>
          {item.tags.map(t => <span key={t} className="label text-[10px] px-2 py-0.5 border border-kraft-dark rounded-full text-ink-soft">#{t}</span>)}
        </div>

        <div className="mt-6 grid grid-cols-3 border-y border-kraft-dark divide-x divide-kraft-dark text-center">
          <div className="py-3"><div className="font-display text-2xl">{logs.length}</div><div className="label text-[9px] text-muted">gånger buren</div></div>
          <div className="py-3"><div className="font-display text-2xl">{cpw === null ? '–' : formatSEK(cpw)}</div><div className="label text-[9px] text-muted">per användning</div></div>
          <div className="py-3"><div className="font-display text-2xl">{logs[0] ? formatDate(logs[0].date).replace(/ \d{4}$/, '') : '–'}</div><div className="label text-[9px] text-muted">senast</div></div>
        </div>

        <button onClick={() => (wornToday ? undoWear(item.id) : logWear(item.id))}
          className={`mt-4 w-full py-4 rounded-full text-[15px] font-semibold border-2 transition-all active:scale-[.98] ${wornToday ? 'border-stamp text-stamp' : 'border-ink bg-ink text-paper hover:bg-stamp hover:border-stamp'}`}>
          {wornToday ? 'Ångra – inte buren idag' : 'Bar idag  ✓'}
        </button>

        <div className="mt-6">
          <Row k="Storlek" v={item.size || '–'} />
          <Row k="Färg" v={item.colors.join(', ') || '–'} />
          <Row k="Passform" v={item.fit ?? '–'} />
          <Row k="Skick" v={item.condition ?? '–'} />
          <Row k="Inköpspris" v={formatSEK(item.purchasePrice)} />
          <Row k="Andrahandsvärde" v={formatSEK(item.resaleValue)} />
          <Row k="Inköpt" v={formatDate(item.purchaseDate)} />
        </div>
        {item.notes && <p className="mt-5 font-display italic text-lg leading-snug text-ink-soft border-l-2 border-stamp pl-3">”{item.notes}”</p>}

        <a href={`#/stylist?item=${item.id}`} className="mt-6 block text-center label py-3 border border-dashed border-ink hover:bg-ink hover:text-paper">Styla det här plagget →</a>

        <div className="mt-4 flex gap-3">
          <button onClick={onEdit} className="flex-1 label py-3 border border-ink hover:bg-ink hover:text-paper">Redigera</button>
          {!confirm
            ? <button onClick={() => setConfirm(true)} className="label px-4 py-3 text-muted hover:text-stamp">Ta bort</button>
            : <button onClick={async () => { await deleteItem(item.id); onDeleted() }} className="label px-4 py-3 bg-stamp text-paper rounded-full">Bekräfta borttagning</button>}
        </div>
      </div>
    </div>
  )
}
