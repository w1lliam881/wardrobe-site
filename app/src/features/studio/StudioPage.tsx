import { useState } from 'react'
import { useItems, useOutfits } from '../../db/repo'
import { filterOutfits } from '../../lib/outfits'
import { OCCASIONS, SEASONS, type Occasion, type Season } from '../../lib/types'
import { Sheet } from '../../ui/Sheet'
import { Chip } from '../wardrobe/Toolbar'
import { OutfitBuilder } from './OutfitBuilder'
import { OutfitCard } from './OutfitCard'
import { OutfitDetail } from './OutfitDetail'

type Panel = { kind: 'new' } | { kind: 'detail'; id: string } | { kind: 'edit'; id: string } | null

export function StudioPage() {
  const items = useItems() ?? []
  const outfits = useOutfits()
  const [occasion, setOccasion] = useState<Occasion | null>(null)
  const [season, setSeason] = useState<Season | null>(null)
  const [panel, setPanel] = useState<Panel>(null)
  const close = () => setPanel(null)

  const all = (outfits ?? []).filter(o => o.deletedAt === null).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const shown = filterOutfits(all, occasion, season)
  const current = panel && 'id' in panel ? all.find(o => o.id === panel.id) : undefined
  const liveItemCount = items.filter(i => i.deletedAt === null).length

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <header className="pt-[max(env(safe-area-inset-top),1.25rem)] md:pt-10 pb-6">
        <div className="flex justify-between label text-muted">
          <span>Arkivet · Avd. 02</span>
          <span className="hidden sm:inline">Looker sammansatta av egna plagg</span>
          <span>{all.length} looker</span>
        </div>
        <div className="mt-5 md:mt-8 flex flex-wrap items-end gap-x-4 gap-y-2 md:gap-8">
          <h1 className="font-display text-[clamp(3.4rem,13vw,8.5rem)] leading-[.82] tracking-[-0.035em]">
            Stu<span className="italic font-light text-stamp">dion</span>
          </h1>
          <span className="stamp text-[11px] md:text-sm rotate-[-7deg] mb-2 md:mb-5 px-2 py-1 whitespace-nowrap">Lookbook</span>
        </div>
        <p className="mt-5 border-t-2 border-ink pt-3 max-w-xl font-display italic text-lg text-ink-soft leading-snug">
          Lägg plaggen på golvet, flytta runt, spara det som funkar.
        </p>
      </header>

      <div className="sticky top-0 z-30 -mx-5 px-5 md:-mx-10 md:px-10 lg:-mx-14 lg:px-14 py-3 bg-paper/92 backdrop-blur-sm border-b border-kraft-dark/60 space-y-2">
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 items-center">
          <span className="label text-muted shrink-0 w-16">Tillfälle</span>
          <Chip active={occasion === null} onClick={() => setOccasion(null)}>Alla</Chip>
          {OCCASIONS.map(o => <Chip key={o} active={occasion === o} onClick={() => setOccasion(occasion === o ? null : o)}>{o}</Chip>)}
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 items-center">
          <span className="label text-muted shrink-0 w-16">Säsong</span>
          <Chip active={season === null} onClick={() => setSeason(null)}>Alla</Chip>
          {SEASONS.map(s => <Chip key={s} active={season === s} onClick={() => setSeason(season === s ? null : s)}>{s}</Chip>)}
        </div>
      </div>

      {outfits && shown.length === 0 && (
        <div className="py-20 text-center">
          <p className="font-display text-3xl italic">{all.length === 0 ? 'Inga looker än.' : 'Inga looker matchar.'}</p>
          <p className="mt-2 text-ink-soft">
            {all.length > 0 ? 'Prova ett annat tillfälle eller en annan säsong.'
              : liveItemCount === 0 ? 'Lägg först in några plagg i garderoben.' : 'Sätt ihop din första look av plaggen du har.'}
          </p>
          {all.length === 0 && (liveItemCount === 0
            ? <a href="#/" className="inline-block mt-6 label px-5 py-3 bg-ink text-paper">Till garderoben</a>
            : <button onClick={() => setPanel({ kind: 'new' })} className="mt-6 label px-5 py-3 bg-ink text-paper">+ Första looken</button>)}
        </div>
      )}

      <ul className="mt-6 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 md:gap-x-8 gap-y-8 md:gap-y-12">
        {shown.map(o => (
          <li key={o.id} className="max-md:even:translate-y-5">
            <OutfitCard outfit={o} items={items} index={all.indexOf(o)} onOpen={() => setPanel({ kind: 'detail', id: o.id })} />
          </li>
        ))}
      </ul>

      {liveItemCount > 0 && (
        <button onClick={() => setPanel({ kind: 'new' })} aria-label="Ny look"
          className="fixed z-40 right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-10 md:right-10 h-16 w-16 rounded-full bg-stamp text-paper shadow-[0_5px_0_#9a440c,0_12px_24px_rgb(0_0_0/.15)] active:translate-y-1 active:shadow-[0_2px_0_#9a440c] transition-all grid place-items-center rotate-[-8deg] hover:rotate-0">
          <span className="font-display text-3xl leading-none -mt-1">+</span>
        </button>
      )}

      <Sheet open={panel?.kind === 'new'} onClose={close} title="Ny look" wide>
        <OutfitBuilder items={items} onDone={id => setPanel({ kind: 'detail', id })} />
      </Sheet>
      <Sheet open={panel?.kind === 'detail' && !!current} onClose={close} title="Look" wide>
        {current && <OutfitDetail outfit={current} items={items} onEdit={() => setPanel({ kind: 'edit', id: current.id })} onDeleted={close} />}
      </Sheet>
      <Sheet open={panel?.kind === 'edit' && !!current} onClose={close} title="Redigera look" wide>
        {current && <OutfitBuilder outfit={current} items={items} onDone={id => setPanel({ kind: 'detail', id })} />}
      </Sheet>
    </div>
  )
}
