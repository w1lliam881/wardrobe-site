import { useRef, useState } from 'react'
import { deletePin, imageThumb, saveImage, savePin, useImageUrl, type PinDraft } from '../../db/repo'
import { ImageError } from '../../lib/image'
import { extractPalette } from '../../lib/palette'
import { COLORS, type BoardPin, type PinKind } from '../../lib/types'

const field = 'w-full bg-transparent border-b border-kraft-dark focus:border-ink outline-none py-1.5 text-[16px]'
const KINDS: { key: PinKind; label: string }[] = [{ key: 'image', label: 'Bild' }, { key: 'note', label: 'Anteckning' }, { key: 'palette', label: 'Färgkort' }]

export function PinForm({ pin, onDone }: { pin?: BoardPin; onDone: () => void }) {
  const [d, setD] = useState<PinDraft>(pin ? { ...pin } : { kind: 'image', imageId: null, text: '', palette: [], tags: [] })
  const [tags, setTags] = useState(pin?.tags.join(', ') ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const preview = useImageUrl(d.imageId, 'full')

  async function onFile(f: File | undefined) {
    if (!f) return
    setBusy(true); setError(null)
    try {
      const id = await saveImage(f)
      const thumb = await imageThumb(id)
      const palette = thumb ? await extractPalette(thumb).catch(() => []) : []
      setD(p => ({ ...p, imageId: id, palette }))
    } catch (e) { setError(e instanceof ImageError ? e.message : 'Något gick fel med bilden.') }
    finally { setBusy(false) }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (d.kind === 'image' && !d.imageId) { setError('Välj en bild.'); return }
    if (d.kind === 'note' && !d.text.trim()) { setError('Skriv något på lappen.'); return }
    if (d.kind === 'palette' && d.palette.length < 2) { setError('Välj minst två färger.'); return }
    setBusy(true)
    await savePin({ ...d, text: d.text.trim(), tags: tags.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean) })
    onDone()
  }

  return (
    <form onSubmit={submit} className="p-5 md:p-7 space-y-6">
      {!pin && (
        <div className="grid grid-cols-3 border-[1.5px] border-ink rounded-[3px] overflow-hidden" role="tablist">
          {KINDS.map(k => (
            <button key={k.key} type="button" role="tab" aria-selected={d.kind === k.key} onClick={() => setD({ ...d, kind: k.key })}
              className={`py-2.5 rounded-full font-display text-lg ${d.kind === k.key ? 'bg-ink text-paper' : 'hover:bg-kraft/60'}`}>{k.label}</button>
          ))}
        </div>
      )}

      {d.kind === 'image' && (
        <div>
          <button type="button" onClick={() => fileRef.current?.click()} className="relative w-full min-h-48 border-2 border-dashed border-kraft-dark bg-paper-2 rounded-2xl grid place-items-center hover:border-ink">
            {preview ? <img src={preview} alt="" className="max-h-[40dvh] w-auto object-contain" /> : <span className="font-display italic text-xl text-muted py-14">{busy ? 'Läser bilden…' : 'Välj en bild – skärmdump, foto, tidningsuppslag'}</span>}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => onFile(e.target.files?.[0])} />
          {d.palette.length > 0 && <p className="mt-2 text-[13px] text-muted">Färgerna nedan har lästs ut ur bilden. Justera om de inte stämmer.</p>}
        </div>
      )}

      {(d.kind === 'image' || d.kind === 'palette') && (
        <div>
          <span className="label text-muted">{d.kind === 'image' ? 'Palett' : 'Färger på kortet'}</span>
          <div className="flex flex-wrap gap-2 mt-2">
            {COLORS.map(c => {
              const on = d.palette.includes(c.name)
              return <button type="button" key={c.name} title={c.name} aria-label={c.name} aria-pressed={on}
                onClick={() => setD({ ...d, palette: on ? d.palette.filter(x => x !== c.name) : [...d.palette, c.name] })}
                className={`h-8 w-8 rounded-full border-2 transition-transform ${on ? 'border-ink scale-110 ring-2 ring-paper ring-inset' : 'border-ink/15'}`} style={{ background: c.hex }} />
            })}
          </div>
        </div>
      )}

      <label className="block"><span className="label text-muted">{d.kind === 'note' ? 'Lappen' : d.kind === 'palette' ? 'Namn på paletten' : 'Bildtext'}</span>
        {d.kind === 'note'
          ? <textarea rows={4} className={`${field} resize-none font-display italic text-xl`} value={d.text} onChange={e => setD({ ...d, text: e.target.value })} placeholder="Mer textur, färre logotyper." />
          : <input className={field} value={d.text} onChange={e => setD({ ...d, text: e.target.value })} placeholder={d.kind === 'palette' ? 't.ex. Hamn i november' : 'Valfritt'} />}
      </label>
      <label className="block"><span className="label text-muted">Taggar (komma emellan)</span>
        <input className={field} value={tags} onChange={e => setTags(e.target.value)} placeholder="workwear, vinter, lager" />
      </label>

      {error && <p role="alert" className="text-stamp text-sm">{error}</p>}
      <button disabled={busy} className="w-full py-4 rounded-full bg-brass text-paper font-semibold text-[15.5px] hover:brightness-105 disabled:opacity-50">{pin ? 'Spara ändringar' : 'Sätt upp på tavlan'}</button>
      {pin && (
        <div className="text-center">
          {!confirm
            ? <button type="button" onClick={() => setConfirm(true)} className="label px-4 py-2 text-muted hover:text-stamp">Ta ner</button>
            : <button type="button" onClick={async () => { await deletePin(pin.id); onDone() }} className="label px-4 py-2 bg-stamp text-paper rounded-full">Bekräfta – ta ner</button>}
        </div>
      )}
    </form>
  )
}
