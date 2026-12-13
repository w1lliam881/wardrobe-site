import { useMemo, useRef, useState } from 'react'
import { saveImage, saveRadar, useImageUrl, type RadarDraft } from '../../db/repo'
import type { BudgetState } from '../../lib/budget'
import { ImageError } from '../../lib/image'
import { evaluateCandidate } from '../../lib/radar'
import { CATEGORIES, CATEGORY_COLORS, COLORS, CONDITIONS, type Condition, type Item, type Outfit, type RadarItem, type WearLog } from '../../lib/types'
import { Silhouette } from '../../ui/Silhouette'
import { Assessment } from './Assessment'

const field = 'w-full bg-transparent border-b border-kraft-dark focus:border-ink outline-none py-1.5 text-[16px]'
const num = (s: string) => (s.trim() === '' ? null : Math.max(0, Math.round(Number(s.replace(/\s/g, '').replace(',', '.')))))
const blank: RadarDraft = { brand: '', model: '', category: 'Överdelar', colors: [], price: null, url: '', imageId: null, notes: '', status: 'watching', size: '', condition: null, source: null, extraCost: null }

export interface EvalContext { items: Item[]; wearLogs: WearLog[]; outfits: Outfit[]; today: string; budget: BudgetState | null }

export function RadarForm({ item, initial, guessed = [], warning, ctx, onDone }: {
  item?: RadarItem; initial?: RadarDraft; guessed?: string[]; warning?: string | null; ctx: EvalContext; onDone: () => void
}) {
  const [d, setD] = useState<RadarDraft>(item ? { ...blank, ...item } : initial ?? blank)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const preview = useImageUrl(d.imageId, 'full')
  const set = <K extends keyof RadarDraft>(k: K, v: RadarDraft[K]) => setD(p => ({ ...p, [k]: v }))
  const isGuess = (k: string) => guessed.includes(k)

  const evaluation = useMemo(() => {
    if (!d.colors.length) return null
    const t = item?.createdAt ?? new Date().toISOString()
    return evaluateCandidate({ candidate: { ...d, id: item?.id ?? 'draft', createdAt: t, updatedAt: t, deletedAt: null }, ...ctx })
  }, [d, ctx, item])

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
    await saveRadar({ ...d, brand: d.brand.trim(), model: d.model.trim(), url: d.url.trim(), size: d.size?.trim() ?? '' })
    onDone()
  }

  const hint = (k: string) => isGuess(k) && <span className="ml-2 normal-case tracking-normal text-[12px] text-stamp">gissat – kontrollera</span>

  return (
    <form onSubmit={submit} className="md:grid md:grid-cols-[1fr_1.1fr]">
      <div className="p-5 md:p-7 bg-paper-2/60 md:border-r border-kraft-dark/50">
        <div className="md:sticky md:top-16">
          <div className="flex gap-4">
            <button type="button" onClick={() => fileRef.current?.click()}
              className="relative w-24 shrink-0 aspect-[4/5] border-2 border-dashed border-kraft-dark bg-paper-2 rounded-2xl flex items-center justify-center hover:border-ink">
              {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <Silhouette category={d.category} color={d.colors[0]} className="h-3/4 w-3/4 opacity-40" />}
              <span className="absolute bottom-1 inset-x-0 text-center label text-[8px] text-ink bg-paper/70">{busy ? 'Sparar…' : preview ? 'Byt bild' : '+ Bild'}</span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => onFile(e.target.files?.[0])} />
            <div className="min-w-0">
              {d.source === 'vinted' && <span className="stamp text-[11.5px]" style={{ color: 'var(--vinted)' }}>Från Vinted</span>}
              <div className="mt-1 label text-[10px] text-ink-soft truncate">{d.brand || 'Märke'}</div>
              <div className="font-display text-2xl leading-tight">{d.model || 'Namnlös spaning'}</div>
              <div className="text-[13px] text-ink-soft mt-1">{[d.size && `Stl ${d.size}`, d.condition].filter(Boolean).join(' · ')}</div>
            </div>
          </div>
          {warning && <p role="status" className="mt-4 text-[14px] text-ink-soft border-l-2 border-stamp pl-3">{warning}</p>}
          <div className="mt-6">
            {evaluation ? <Assessment e={evaluation} price={d.price} extra={d.extraCost} /> : <p className="font-display italic text-xl text-muted">Välj färg så kommer bedömningen här.</p>}
          </div>
        </div>
      </div>

      <div className="p-5 md:p-7 space-y-6">
        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
          <label className="block"><span className="label text-muted">Märke</span><input className={field} value={d.brand} onChange={e => set('brand', e.target.value)} autoComplete="off" /></label>
          <label className="block"><span className="label text-muted">Modell</span><input className={field} value={d.model} onChange={e => set('model', e.target.value)} autoComplete="off" /></label>
        </div>
        <div>
          <span className="label text-muted">Kategori{hint('kategori')}</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {CATEGORIES.map(c => (
              <button type="button" key={c} onClick={() => set('category', c)} aria-pressed={d.category === c}
                style={d.category === c ? { background: CATEGORY_COLORS[c].tag, borderColor: CATEGORY_COLORS[c].deep } : { borderColor: CATEGORY_COLORS[c].tag }}
                className={`label px-2.5 py-1 rounded-full border-[1.5px] ${d.category === c ? 'text-ink' : 'text-ink-soft'}`}>{c}</button>
            ))}
          </div>
        </div>
        <div>
          <span className="label text-muted">Färg{hint('färg')}</span>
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
          <label className="block"><span className="label text-muted">Pris (kr){hint('pris')}</span><input inputMode="numeric" className={field} value={d.price ?? ''} onChange={e => set('price', num(e.target.value))} /></label>
          <label className="block"><span className="label text-muted">Avgift + frakt (kr)</span><input inputMode="numeric" className={field} value={d.extraCost ?? ''} onChange={e => set('extraCost', num(e.target.value))} placeholder="0" /></label>
          <label className="block"><span className="label text-muted">Storlek</span><input className={field} value={d.size ?? ''} onChange={e => set('size', e.target.value)} /></label>
          <label className="block"><span className="label text-muted">Skick</span>
            <select className={field} value={d.condition ?? ''} onChange={e => set('condition', (e.target.value || null) as Condition | null)}>
              <option value="">–</option>{CONDITIONS.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <label className="block"><span className="label text-muted">Länk</span><input type="url" inputMode="url" className={field} value={d.url} onChange={e => set('url', e.target.value)} placeholder="https://" /></label>
        <label className="block"><span className="label text-muted">Varför vill du ha den?</span><textarea rows={2} className={`${field} resize-none`} value={d.notes} onChange={e => set('notes', e.target.value)} /></label>
        {error && <p role="alert" className="text-stamp text-sm">{error}</p>}
        <button disabled={busy} className="w-full py-4 rounded-full bg-brass text-paper font-semibold text-[15.5px] hover:brightness-105 disabled:opacity-50">{item ? 'Spara ändringar' : 'Lägg på radarn'}</button>
      </div>
    </form>
  )
}
