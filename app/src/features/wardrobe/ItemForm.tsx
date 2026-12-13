import { useRef, useState } from 'react'
import { saveImage, saveItem, useImageUrl, type ItemDraft } from '../../db/repo'
import { ImageError } from '../../lib/image'
import { IMPORT_TAG } from '../../lib/bulkImport'
import { CATEGORIES, CATEGORY_COLORS, COLORS, CONDITIONS, FITS, type Category, type Condition, type Fit, type Item } from '../../lib/types'
import { Silhouette } from '../../ui/Silhouette'

const blank: ItemDraft = {
  brand: '', model: '', category: 'Överdelar', size: '', colors: [], fit: null, condition: null,
  purchasePrice: null, resaleValue: null, purchaseDate: null, tags: [], notes: '', imageId: null,
}

const field = 'w-full bg-transparent border-b border-kraft-dark focus:border-ink outline-none py-1.5 text-[16px]'

function L({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className="label text-muted">{label}</span>{children}</label>
}

const num = (s: string) => (s.trim() === '' ? null : Math.max(0, Math.round(Number(s.replace(/\s/g, '').replace(',', '.')))))

export function ItemForm({ item, onDone }: { item?: Item; onDone: (id: string) => void }) {
  const [d, setD] = useState<ItemDraft>(item ? { ...item } : blank)
  const [tags, setTags] = useState(item?.tags.join(', ') ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const preview = useImageUrl(d.imageId, 'full')
  const set = <K extends keyof ItemDraft>(k: K, v: ItemDraft[K]) => setD(p => ({ ...p, [k]: v }))

  async function onFile(f: File | undefined) {
    if (!f) return
    setBusy(true); setError(null)
    try { set('imageId', await saveImage(f)) }
    catch (e) { setError(e instanceof ImageError ? e.message : 'Något gick fel med bilden.') }
    finally { setBusy(false) }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!d.brand.trim() && !d.model.trim()) { setError('Fyll i åtminstone märke eller modell.'); return }
    setBusy(true)
    const id = await saveItem({ ...d, brand: d.brand.trim(), model: d.model.trim(), tags: tags.split(',').map(t => t.trim()).filter(t => t && t !== IMPORT_TAG) })
    onDone(id)
  }

  return (
    <form onSubmit={submit} className="p-5 md:p-7 space-y-6">
      <div className="flex gap-4 items-stretch">
        <button type="button" onClick={() => fileRef.current?.click()}
          className="relative w-32 shrink-0 aspect-[4/5] border-2 border-dashed border-kraft-dark bg-paper-2 rounded-2xl flex items-center justify-center hover:border-ink">
          {preview ? <img src={preview} alt="" className="h-full w-full object-contain p-1" />
            : <Silhouette category={d.category} color={d.colors[0]} className="h-3/4 w-3/4 opacity-40" />}
          <span className="absolute bottom-1.5 inset-x-0 text-center label text-[9px] text-ink">{busy ? 'Sparar…' : preview ? 'Byt foto' : '+ Foto'}</span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => onFile(e.target.files?.[0])} />
        <div className="flex-1 space-y-4">
          <L label="Märke"><input className={field} value={d.brand} onChange={e => set('brand', e.target.value)} autoComplete="off" /></L>
          <L label="Modell"><input className={field} value={d.model} onChange={e => set('model', e.target.value)} autoComplete="off" /></L>
        </div>
      </div>

      <div>
        <span className="label text-muted">Kategori</span>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {CATEGORIES.map(c => (
            <button type="button" key={c} onClick={() => set('category', c as Category)}
              style={d.category === c ? { background: CATEGORY_COLORS[c].tag, borderColor: CATEGORY_COLORS[c].deep } : { borderColor: CATEGORY_COLORS[c].tag }}
              className={`label px-2.5 py-1 rounded-full border-[1.5px] ${d.category === c ? 'text-ink' : 'text-ink-soft'}`}>{c}</button>
          ))}
        </div>
      </div>

      <div>
        <span className="label text-muted">Färg</span>
        <div className="flex flex-wrap gap-2 mt-2">
          {COLORS.map(c => {
            const on = d.colors.includes(c.name)
            return (
              <button type="button" key={c.name} title={c.name} aria-label={c.name} aria-pressed={on}
                onClick={() => set('colors', on ? d.colors.filter(x => x !== c.name) : [...d.colors, c.name])}
                className={`h-8 w-8 rounded-full border-2 transition-transform ${on ? 'border-ink scale-110 ring-2 ring-paper ring-inset' : 'border-ink/15'}`} style={{ background: c.hex }} />
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-4">
        <L label="Storlek"><input className={field} value={d.size} onChange={e => set('size', e.target.value)} /></L>
        <L label="Inköpt"><input type="date" className={field} value={d.purchaseDate ?? ''} onChange={e => set('purchaseDate', e.target.value || null)} /></L>
        <L label="Passform">
          <select className={field} value={d.fit ?? ''} onChange={e => set('fit', (e.target.value || null) as Fit | null)}>
            <option value="">–</option>{FITS.map(f => <option key={f}>{f}</option>)}
          </select>
        </L>
        <L label="Skick">
          <select className={field} value={d.condition ?? ''} onChange={e => set('condition', (e.target.value || null) as Condition | null)}>
            <option value="">–</option>{CONDITIONS.map(f => <option key={f}>{f}</option>)}
          </select>
        </L>
        <L label="Inköpspris (kr)"><input inputMode="numeric" className={field} value={d.purchasePrice ?? ''} onChange={e => set('purchasePrice', num(e.target.value))} /></L>
        <L label="Andrahandsvärde (kr)"><input inputMode="numeric" className={field} value={d.resaleValue ?? ''} onChange={e => set('resaleValue', num(e.target.value))} /></L>
      </div>

      <L label="Taggar (komma emellan)"><input className={field} value={tags} onChange={e => setTags(e.target.value)} placeholder="ull, vinter, kontor" /></L>
      <L label="Anteckningar"><textarea rows={3} className={`${field} resize-none`} value={d.notes} onChange={e => set('notes', e.target.value)} /></L>

      {error && <p role="alert" className="text-stamp text-sm">{error}</p>}
      <button disabled={busy} className="w-full py-4 rounded-full bg-brass text-paper font-semibold text-[15.5px] hover:brightness-105 disabled:opacity-50">
        {item ? 'Spara ändringar' : 'Arkivera plagget'}
      </button>
    </form>
  )
}
