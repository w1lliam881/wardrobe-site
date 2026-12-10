import { useState } from 'react'
import { useImageUrl, useItems, usePins } from '../../db/repo'
import { hexOf } from '../../lib/palette'
import { CATEGORY_COLORS, type BoardPin, type Item } from '../../lib/types'
import { PageHeader } from '../../ui/PageHeader'
import { Sheet } from '../../ui/Sheet'
import { ItemImage } from '../wardrobe/ItemImage'
import { Chip } from '../wardrobe/Toolbar'
import { PinForm } from './PinForm'

type Panel = { kind: 'new' } | { kind: 'view'; pin: BoardPin } | { kind: 'edit'; pin: BoardPin } | null
const TILT = [-2.2, 1.4, -0.8, 2, -1.5, 0.9, -2.6, 1.8]

export function matchingItems(pin: BoardPin, items: Item[]): Item[] {
  return items.filter(i => i.deletedAt === null && i.colors[0] && pin.palette.includes(i.colors[0]))
}

export function BoardPage() {
  const items = useItems() ?? []
  const pins = usePins().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const [tag, setTag] = useState<string | null>(null)
  const [panel, setPanel] = useState<Panel>(null)
  const tags = [...new Set(pins.flatMap(p => p.tags))].sort((a, b) => a.localeCompare(b, 'sv'))
  const shown = tag ? pins.filter(p => p.tags.includes(tag)) : pins

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <PageHeader dept="06" title="Bo" accent="ard" right={<span>{pins.length} uppsatta</span>}
        intro="Bilder, färger och tankar om hur du vill klä dig. Färgerna i varje bild jämförs med det du redan har." />

      {tags.length > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 mb-6">
          <Chip active={tag === null} onClick={() => setTag(null)}>Allt</Chip>
          {tags.map(t => <Chip key={t} active={tag === t} onClick={() => setTag(tag === t ? null : t)}>#{t}</Chip>)}
        </div>
      )}

      <div className="overflow-hidden -mx-5 md:mx-0 px-4 md:px-7 py-8 md:py-10 bg-kraft/70 md:rounded-sm shadow-[inset_0_1px_8px_rgb(40_40_30/.12)]"
        style={{ backgroundImage: 'radial-gradient(rgb(120 110 90 / .10) 1px, transparent 1.2px)', backgroundSize: '7px 7px' }}>
        {shown.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-display text-3xl italic">{pins.length ? 'Inget med den taggen.' : 'Tavlan är tom.'}</p>
            <p className="mt-2 text-ink-soft">Sätt upp en bild som inspirerar dig, en lapp eller ett färgkort.</p>
            <button onClick={() => setPanel({ kind: 'new' })} className="mt-6 label px-6 py-3.5 bg-ink text-paper hover:bg-stamp">Sätt upp något</button>
          </div>
        ) : (
          <ul className="columns-2 md:columns-3 xl:columns-4 gap-4 md:gap-6">
            {shown.map((p, n) => (
              <li key={p.id} className="break-inside-avoid mb-5 md:mb-7">
                <button onClick={() => setPanel({ kind: 'view', pin: p })} className="relative block w-full text-left transition-transform duration-300 hover:rotate-0 hover:-translate-y-1 hover:z-10"
                  style={{ rotate: `${TILT[n % TILT.length]}deg` }}>
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 h-5 w-16 bg-[#f6efdc]/85 shadow-sm" style={{ rotate: `${-TILT[(n + 3) % TILT.length] * 2}deg` }} aria-hidden />
                  <PinFace pin={p} matches={matchingItems(p, items).length} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button onClick={() => setPanel({ kind: 'new' })} aria-label="Sätt upp något nytt"
        className="fixed z-40 right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-10 md:right-10 h-16 w-16 rounded-full bg-stamp text-paper shadow-[0_5px_0_#9a440c,0_12px_24px_rgb(0_0_0/.15)] active:translate-y-1 active:shadow-[0_2px_0_#9a440c] transition-all grid place-items-center rotate-[-8deg] hover:rotate-0">
        <span className="font-display text-3xl leading-none -mt-1">+</span>
      </button>

      <Sheet open={panel !== null} onClose={() => setPanel(null)} title={panel?.kind === 'new' ? 'Sätt upp på tavlan' : panel?.kind === 'edit' ? 'Redigera' : 'Från tavlan'} wide={panel?.kind === 'view'}>
        {panel?.kind === 'view' && <PinDetail pin={panel.pin} items={items} onEdit={() => setPanel({ kind: 'edit', pin: panel.pin })} />}
        {(panel?.kind === 'new' || panel?.kind === 'edit') && <PinForm key={panel.kind === 'edit' ? panel.pin.id : 'new'} pin={panel.kind === 'edit' ? panel.pin : undefined} onDone={() => setPanel(null)} />}
      </Sheet>
    </div>
  )
}

function Swatches({ palette, big }: { palette: string[]; big?: boolean }) {
  return (
    <span className="flex">
      {palette.map(c => <span key={c} className={`${big ? 'h-10 flex-1' : 'h-3.5 w-3.5 -mr-1 rounded-full border border-[#fbfbf8]'}`} style={{ background: hexOf(c) }} title={c} />)}
    </span>
  )
}

function PinFace({ pin, matches }: { pin: BoardPin; matches: number }) {
  const url = useImageUrl(pin.imageId, 'thumb')
  if (pin.kind === 'note') return (
    <span className="block bg-[#fdfbf2] px-5 pt-6 pb-5 shadow-[0_10px_18px_-12px_rgb(40_40_30/.45)]"
      style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 27px, rgb(74 102 133 / .22) 27px 28px)', backgroundPositionY: '18px' }}>
      <span className="block font-display italic text-[22px] leading-[28px] text-ink">{pin.text}</span>
      {pin.tags.length > 0 && <span className="block mt-3 label text-[9px] text-muted">{pin.tags.map(t => `#${t}`).join(' ')}</span>}
    </span>
  )
  if (pin.kind === 'palette') return (
    <span className="block bg-[#fbfbf8] p-2.5 pb-3 shadow-[0_10px_18px_-12px_rgb(40_40_30/.45)]">
      <span className="flex flex-col">{pin.palette.map(c => (
        <span key={c} className="h-11 flex items-end justify-between px-2 pb-1" style={{ background: hexOf(c) }}>
          <span className="label text-[8px]" style={{ color: ['Vit', 'Beige', 'Gul'].includes(c) ? '#222' : '#f5f3ea' }}>{c}</span>
        </span>
      ))}</span>
      <span className="block mt-2.5 font-display text-lg leading-tight">{pin.text || 'Färgkort'}</span>
      <span className="block label text-[9px] text-muted mt-0.5">{matches ? `${matches} plagg i garderoben` : 'Inget i garderoben än'}</span>
    </span>
  )
  return (
    <span className="block bg-[#fbfbf8] p-2 pb-2.5 shadow-[0_10px_18px_-12px_rgb(40_40_30/.45)]">
      {url ? <img src={url} alt={pin.text || 'Inspiration'} className="block w-full h-auto" /> : <span className="block aspect-[4/5] bg-paper-2" />}
      <span className="mt-2 flex items-center justify-between gap-2">
        <Swatches palette={pin.palette} />
        <span className="label text-[8px] text-muted">{matches ? `${matches} matchar` : ''}</span>
      </span>
      {pin.text && <span className="block mt-1.5 text-[13px] leading-snug text-ink-soft">{pin.text}</span>}
    </span>
  )
}

function PinDetail({ pin, items, onEdit }: { pin: BoardPin; items: Item[]; onEdit: () => void }) {
  const url = useImageUrl(pin.imageId, 'full')
  const matches = matchingItems(pin, items)
  return (
    <div className="md:grid md:grid-cols-[1.2fr_1fr]">
      <div className="p-5 md:p-8 bg-paper-2/60 md:border-r border-kraft-dark/50 grid place-items-center">
        {pin.kind === 'image' && url && <img src={url} alt={pin.text || 'Inspiration'} className="max-h-[60dvh] w-auto shadow-lg" />}
        {pin.kind === 'note' && <p className="font-display italic text-3xl leading-snug py-10 max-w-md">{pin.text}</p>}
        {pin.kind === 'palette' && <div className="w-full max-w-sm"><Swatches palette={pin.palette} big /><p className="mt-3 font-display text-2xl">{pin.text}</p></div>}
      </div>
      <div className="p-6 md:p-8">
        {pin.palette.length > 0 && <>
          <div className="label text-muted">Paletten</div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
            {pin.palette.map(c => <li key={c} className="flex items-center gap-2"><span className="h-5 w-5 rounded-full border border-ink/15" style={{ background: hexOf(c) }} /><span className="text-[15px]">{c}</span></li>)}
          </ul>
          <h3 className="mt-7 font-display text-2xl">{matches.length ? `Du har ${matches.length} plagg i de här färgerna` : 'Inget i garderoben matchar än'}</h3>
          {matches.length > 0 ? (
            <ul className="mt-3 grid grid-cols-4 gap-2">
              {matches.map(i => <li key={i.id} title={i.model} className="aspect-square p-1.5" style={{ background: CATEGORY_COLORS[i.category].tag }}><ItemImage item={i} size="thumb" className="h-full w-full" /></li>)}
            </ul>
          ) : <p className="mt-2 text-ink-soft">Om du gillar den här looken saknas de färgerna hos dig. Lägg en spaning på <a href="#/radar" className="underline">Radarn</a>.</p>}
        </>}
        {pin.tags.length > 0 && <p className="mt-6 label text-[10px] text-muted">{pin.tags.map(t => `#${t}`).join('  ')}</p>}
        <button onClick={onEdit} className="mt-8 w-full label py-3 border border-ink hover:bg-ink hover:text-paper">Redigera</button>
      </div>
    </div>
  )
}
