import { useRef, useState } from 'react'
import { deleteEntry, saveEntry, saveImage } from '../../db/repo'
import { addDays, longDate, relativeDay, type DayRecord } from '../../lib/diary'
import { ImageError } from '../../lib/image'
import { liveItemsOf, toggleItem } from '../../lib/outfits'
import { OCCASIONS, RATINGS, type Item, type Occasion, type Outfit, type Rating } from '../../lib/types'
import { ItemPicker } from '../../ui/ItemPicker'
import { Chip } from '../wardrobe/Toolbar'
import { DayPicture } from './DayPicture'
import { RATING_STYLE } from './rating'

const field = 'w-full bg-transparent border-b border-kraft-dark focus:border-ink outline-none py-1.5 text-[16px]'

export function EntryEditor({ date: initialDate, today, record, yesterday, items, outfits, initialItemIds, onDone }: {
  date: string; today: string; record: DayRecord | null; yesterday: DayRecord | null
  items: Item[]; outfits: Outfit[]; initialItemIds?: string[]; onDone: () => void
}) {
  const e = record?.entry
  const [date, setDate] = useState(initialDate)
  const [itemIds, setItemIds] = useState<string[]>(initialItemIds ?? record?.itemIds ?? [])
  const [photoId, setPhotoId] = useState<string | null>(e?.photoId ?? null)
  const [rating, setRating] = useState<Rating | null>(e?.rating ?? null)
  const [occasion, setOccasion] = useState<Occasion | null>(e?.occasion ?? null)
  const [note, setNote] = useState(e?.note ?? '')
  const [outfitId, setOutfitId] = useState<string | null>(e?.outfitId ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const selected = itemIds.map(id => items.find(i => i.id === id)).filter((i): i is Item => !!i && i.deletedAt === null)
  const looks = outfits.filter(o => o.deletedAt === null)

  async function onPhoto(f: File | undefined) {
    if (!f) return
    setBusy(true); setError(null)
    try { setPhotoId(await saveImage(f)) }
    catch (err) { setError(err instanceof ImageError ? err.message : 'Bilden kunde inte sparas.') }
    finally { setBusy(false) }
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    if (selected.length === 0 && !photoId) { setError('Välj minst ett plagg eller lägg till ett foto.'); return }
    setBusy(true)
    if (record?.entry && date !== initialDate) await deleteEntry(initialDate)
    await saveEntry({ date, itemIds: selected.map(i => i.id), photoId, rating, occasion, note: note.trim(), outfitId })
    onDone()
  }

  return (
    <form onSubmit={submit} className="md:grid md:grid-cols-[1fr_1.2fr]">
      <div className="p-5 md:p-7 bg-paper-2/60 md:border-r border-kraft-dark/50">
        <div className="md:sticky md:top-16">
          <figure className="polaroid mx-auto max-w-[250px] md:max-w-none -rotate-2">
            <DayPicture photoId={photoId} items={selected} size="full" />
            <figcaption className="py-3 px-1 flex items-baseline justify-between gap-2">
              <span className="font-display italic text-lg leading-none">{relativeDay(date, today)}, {longDate(date)}</span>
              {rating && <span key={rating} className="stamp stamp-hit text-[11.5px] shrink-0" style={{ color: RATING_STYLE[rating].color }}>{RATING_STYLE[rating].label}</span>}
            </figcaption>
          </figure>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={ev => onPhoto(ev.target.files?.[0])} />
          <div className="mt-4 flex gap-2 justify-center">
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="label px-4 py-2.5 border border-ink hover:bg-ink hover:text-paper disabled:opacity-40 rounded-full">
              {photoId ? 'Byt foto' : 'Lägg till spegelbild'}
            </button>
            {photoId && <button type="button" onClick={() => setPhotoId(null)} className="label px-3 py-2.5 text-muted hover:text-stamp">Ta bort foto</button>}
          </div>
          {!photoId && <p className="mt-2 text-center text-[13px] text-muted">Utan foto visas plaggen som en flat lay.</p>}
        </div>
      </div>

      <div className="p-5 md:p-7 space-y-6">
        <label className="block"><span className="label text-muted">Dag</span>
          <input type="date" className={field} value={date} max={today} onChange={ev => ev.target.value && setDate(ev.target.value)} />
        </label>

        <section>
          <div className="label text-muted mb-2">Vad hade du på dig?</div>
          {(yesterday?.itemIds.length || looks.length > 0) ? (
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap mb-3">
              {yesterday && yesterday.itemIds.length > 0 && yesterday.date === addDays(date, -1) &&
                <Chip active={false} onClick={() => { setItemIds(yesterday.itemIds); setOutfitId(null) }}>Samma som igår</Chip>}
              {looks.map(o => (
                <Chip key={o.id} active={outfitId === o.id} onClick={() => { setItemIds(liveItemsOf(o, items).map(i => i.id)); setOutfitId(o.id); if (o.occasion && !occasion) setOccasion(o.occasion) }}>
                  {o.name || 'Namnlös look'}
                </Chip>
              ))}
            </div>
          ) : null}
          <ItemPicker items={items} selected={itemIds} onToggle={id => { setItemIds(toggleItem(itemIds, id)); setOutfitId(null) }} />
        </section>

        <section>
          <div className="label text-muted mb-2">Hur kändes det?</div>
          <div className="grid grid-cols-3 gap-2">
            {RATINGS.map(r => {
              const on = rating === r.key
              const st = RATING_STYLE[r.key]
              return (
                <button key={r.key} type="button" aria-pressed={on} onClick={() => setRating(on ? null : r.key)}
                  className={`py-3 border-[1.5px] rounded-[3px] font-display text-lg transition-all active:scale-95 ${on ? 'text-paper' : 'text-ink border-kraft-dark hover:border-ink'}`}
                  style={on ? { background: st.color, borderColor: st.color } : undefined}>
                  {r.label}
                </button>
              )
            })}
          </div>
          <p className="mt-1.5 text-[13px] text-muted">Stylisten lär sig av det här: kombinationer du gillar föreslås oftare, de du inte gillar mer sällan.</p>
        </section>

        <section>
          <div className="label text-muted mb-2">Tillfälle</div>
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map(o => <Chip key={o} active={occasion === o} onClick={() => setOccasion(occasion === o ? null : o)}>{o}</Chip>)}
          </div>
        </section>

        <label className="block"><span className="label text-muted">Anteckning</span>
          <textarea rows={2} className={`${field} resize-none`} value={note} onChange={ev => setNote(ev.target.value)} placeholder="Väder, var du var, vad som funkade" />
        </label>

        {error && <p role="alert" className="text-stamp text-sm">{error}</p>}
        <button disabled={busy} className="w-full py-4 rounded-full bg-brass text-paper font-semibold text-[15.5px] hover:brightness-105 disabled:opacity-50">Spara dagen</button>
        {record?.entry && (
          <div className="text-center">
            {!confirm
              ? <button type="button" onClick={() => setConfirm(true)} className="label px-4 py-2 text-muted hover:text-stamp">Radera dagen</button>
              : <button type="button" onClick={async () => { await deleteEntry(initialDate); onDone() }} className="label px-4 py-2 bg-stamp text-paper rounded-full">Bekräfta – radera {longDate(initialDate)}</button>}
          </div>
        )}
      </div>
    </form>
  )
}
