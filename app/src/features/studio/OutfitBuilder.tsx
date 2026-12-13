import { useRef, useState } from 'react'
import { saveImage, saveOutfit, type OutfitDraft } from '../../db/repo'
import { ImageError } from '../../lib/image'
import { liveItemsOf, toggleItem } from '../../lib/outfits'
import { OCCASIONS, SEASONS, type Item, type Outfit } from '../../lib/types'
import { ItemPicker } from '../../ui/ItemPicker'
import { Chip } from '../wardrobe/Toolbar'
import { OutfitPicture } from './OutfitPicture'

const field = 'w-full bg-transparent border-b border-kraft-dark focus:border-ink outline-none py-2 text-[16px]'

export function OutfitBuilder({ outfit, items, initialItemIds = [], onDone }: { outfit?: Outfit; items: Item[]; initialItemIds?: string[]; onDone: (id: string) => void }) {
  const [d, setD] = useState<OutfitDraft>(outfit
    ? { id: outfit.id, name: outfit.name, itemIds: outfit.itemIds, occasion: outfit.occasion, seasons: outfit.seasons, notes: outfit.notes, photoId: outfit.photoId ?? null }
    : { name: '', itemIds: initialItemIds, occasion: null, seasons: [], notes: '', photoId: null })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function onPhoto(f: File | undefined) {
    if (!f) return
    setBusy(true); setError(null)
    try { const photoId = await saveImage(f); setD(cur => ({ ...cur, photoId })) }
    catch (err) { setError(err instanceof ImageError ? err.message : 'Bilden kunde inte sparas.') }
    finally { setBusy(false) }
  }
  const selected = liveItemsOf({ ...(outfit ?? ({} as Outfit)), itemIds: d.itemIds }, items)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (selected.length === 0 && !d.photoId) { setError('Välj minst ett plagg eller lägg till ett foto.'); return }
    onDone(await saveOutfit({ ...d, name: d.name.trim(), itemIds: selected.map(i => i.id) }))
  }

  return (
    <form onSubmit={submit} className="md:grid md:grid-cols-[1fr_1.15fr]">
      <div className="p-5 md:p-7 md:border-r border-kraft-dark/50 bg-paper-2/60">
        <div className="md:sticky md:top-16">
          <div className="label text-muted mb-2 flex justify-between"><span>Förhandsvisning</span><span>{selected.length} plagg</span></div>
          <OutfitPicture photoId={d.photoId} items={selected} size="full" className="mx-auto max-w-[260px] md:max-w-none" />
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={ev => onPhoto(ev.target.files?.[0])} />
          <div className="mt-3 flex justify-center gap-2">
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="rounded-full border border-kraft-dark px-4 py-2 text-[14px] hover:border-ink disabled:opacity-40">
              {busy ? 'Sparar…' : d.photoId ? 'Byt foto' : 'Lägg till foto'}
            </button>
            {d.photoId && <button type="button" onClick={() => setD({ ...d, photoId: null })} className="px-3 py-2 text-[14px] text-muted hover:text-ink">Ta bort foto</button>}
          </div>
          <p className="mt-2 text-center text-[13px] text-muted">{d.photoId ? 'Fotot visas i stället för plaggen.' : 'En spegelbild eller ett foto från inspiration – utan foto läggs plaggen ut platt.'}</p>
        </div>
      </div>

      <div className="p-5 md:p-7 space-y-6">
        <section>
          <div className="label text-muted mb-2">Välj plagg</div>
          <ItemPicker items={items} selected={d.itemIds} onToggle={id => setD({ ...d, itemIds: toggleItem(d.itemIds, id) })} />
        </section>

        <label className="block"><span className="label text-muted">Namn på looken</span>
          <input className={field} value={d.name} onChange={e => setD({ ...d, name: e.target.value })} placeholder="t.ex. Söndagspromenad" />
        </label>

        <section>
          <div className="label text-muted mb-2">Tillfälle</div>
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map(o => <Chip key={o} active={d.occasion === o} onClick={() => setD({ ...d, occasion: d.occasion === o ? null : o })}>{o}</Chip>)}
          </div>
        </section>
        <section>
          <div className="label text-muted mb-2">Säsong <span className="normal-case tracking-normal">(ingen vald = året runt)</span></div>
          <div className="flex flex-wrap gap-2">
            {SEASONS.map(s => <Chip key={s} active={d.seasons.includes(s)} onClick={() => setD({ ...d, seasons: d.seasons.includes(s) ? d.seasons.filter(x => x !== s) : [...d.seasons, s] })}>{s}</Chip>)}
          </div>
        </section>
        <label className="block"><span className="label text-muted">Anteckningar</span>
          <textarea rows={2} className={`${field} resize-none`} value={d.notes} onChange={e => setD({ ...d, notes: e.target.value })} />
        </label>

        {error && <p role="alert" className="text-stamp text-sm">{error}</p>}
        <button disabled={busy} className="w-full py-4 rounded-full bg-ink text-paper font-medium text-[15.5px] hover:opacity-90 disabled:opacity-50">{outfit ? 'Spara ändringar' : 'Spara looken'}</button>
      </div>
    </form>
  )
}
