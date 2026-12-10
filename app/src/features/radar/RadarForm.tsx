import { useRef, useState } from 'react'
import { saveImage, saveRadar, useImageUrl, type RadarDraft } from '../../db/repo'
import { ImageError } from '../../lib/image'
import { CATEGORIES, CATEGORY_COLORS, COLORS, type RadarItem } from '../../lib/types'
import { Silhouette } from '../../ui/Silhouette'

const field = 'w-full bg-transparent border-b border-kraft-dark focus:border-ink outline-none py-1.5 text-[16px]'
const num = (s: string) => (s.trim() === '' ? null : Math.max(0, Math.round(Number(s.replace(/\s/g, '').replace(',', '.')))))
const blank: RadarDraft = { brand: '', model: '', category: 'Överdelar', colors: [], price: null, url: '', imageId: null, notes: '', status: 'watching' }

export function RadarForm({ item, onDone }: { item?: RadarItem; onDone: () => void }) {
  const [d, setD] = useState<RadarDraft>(item ? { ...item } : blank)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const preview = useImageUrl(d.imageId, 'full')
  const set = <K extends keyof RadarDraft>(k: K, v: RadarDraft[K]) => setD(p => ({ ...p, [k]: v }))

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
    if (d.colors.length === 0) { setError('Välj en färg – annars kan stylisten inte bedöma den.'); return }
    setBusy(true)
    await saveRadar({ ...d, brand: d.brand.trim(), model: d.model.trim(), url: d.url.trim() })
    onDone()
  }

  return (
    <form onSubmit={submit} className="p-5 md:p-7 space-y-6">
      <div className="flex gap-4 items-stretch">
        <button type="button" onClick={() => fileRef.current?.click()}
          className="relative w-28 shrink-0 aspect-[4/5] border-2 border-dashed border-kraft-dark bg-paper-2 flex items-center justify-center hover:border-ink">
          {preview ? <img src={preview} alt="" className="h-full w-full object-contain p-1" />
            : <Silhouette category={d.category} color={d.colors[0]} className="h-3/4 w-3/4 opacity-40" />}
          <span className="absolute bottom-1.5 inset-x-0 text-center label text-[9px] text-ink">{busy ? 'Sparar…' : preview ? 'Byt bild' : '+ Bild'}</span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => onFile(e.target.files?.[0])} />
        <div className="flex-1 space-y-4">
          <label className="block"><span className="label text-muted">Märke</span><input className={field} value={d.brand} onChange={e => set('brand', e.target.value)} autoComplete="off" /></label>
          <label className="block"><span className="label text-muted">Modell</span><input className={field} value={d.model} onChange={e => set('model', e.target.value)} autoComplete="off" /></label>
        </div>
      </div>
      <div>
        <span className="label text-muted">Kategori</span>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {CATEGORIES.map(c => (
            <button type="button" key={c} onClick={() => set('category', c)}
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
            return <button type="button" key={c.name} title={c.name} aria-label={c.name} aria-pressed={on}
              onClick={() => set('colors', on ? d.colors.filter(x => x !== c.name) : [...d.colors, c.name])}
              className={`h-8 w-8 rounded-full border-2 transition-transform ${on ? 'border-ink scale-110 ring-2 ring-paper ring-inset' : 'border-ink/15'}`} style={{ background: c.hex }} />
          })}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-4">
        <label className="block"><span className="label text-muted">Pris (kr)</span><input inputMode="numeric" className={field} value={d.price ?? ''} onChange={e => set('price', num(e.target.value))} /></label>
        <label className="block"><span className="label text-muted">Länk</span><input type="url" inputMode="url" className={field} value={d.url} onChange={e => set('url', e.target.value)} placeholder="https://" /></label>
      </div>
      <label className="block"><span className="label text-muted">Varför vill du ha den?</span><textarea rows={2} className={`${field} resize-none`} value={d.notes} onChange={e => set('notes', e.target.value)} /></label>
      {error && <p role="alert" className="text-stamp text-sm">{error}</p>}
      <button disabled={busy} className="w-full py-3.5 bg-ink text-paper label text-[12px] hover:bg-stamp disabled:opacity-50">{item ? 'Spara ändringar' : 'Lägg på radarn'}</button>
    </form>
  )
}
