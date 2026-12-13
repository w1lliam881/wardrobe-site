import { useRef, useState } from 'react'
import { unzip } from 'fflate'
import { saveImage, saveItem } from '../../db/repo'
import { averageHash, guessFromFileName, hashDistance, IMPORT_TAG, isImageEntry, pickOnePerPhoto } from '../../lib/bulkImport'

type Source = { path: string; blob: Blob }
type State =
  | { step: 'pick' }
  | { step: 'work'; done: number; total: number }
  | { step: 'done'; created: number; dupes: number; failed: string[] }

const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', heif: 'image/heif', avif: 'image/avif' }
const mimeOf = (p: string) => MIME[p.split('.').pop()!.toLowerCase()] ?? 'application/octet-stream'
const isZip = (f: File) => /\.zip$/i.test(f.name) || f.type.includes('zip')

function readZip(file: File): Promise<Source[]> {
  return file.arrayBuffer().then(buf => new Promise((resolve, reject) => {
    unzip(new Uint8Array(buf), { filter: f => isImageEntry(f.name) }, (err, files) => {
      if (err) return reject(err)
      resolve(Object.entries(files).map(([path, data]) => ({ path, blob: new Blob([data as BlobPart], { type: mimeOf(path) }) })))
    })
  }))
}

async function fingerprint(blob: Blob): Promise<string> {
  const bmp = await createImageBitmap(blob)
  try {
    const c = document.createElement('canvas')
    c.width = 8; c.height = 8
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 8, 8) // transparent PNG and its JPG twin compare on white
    ctx.drawImage(bmp, 0, 0, 8, 8)
    const px = ctx.getImageData(0, 0, 8, 8).data
    const gray: number[] = []
    for (let i = 0; i < px.length; i += 4) gray.push(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114)
    return averageHash(gray)
  } finally { bmp.close() }
}

export function BulkImport({ knownBrands, onShow }: { knownBrands: string[]; onShow: () => void }) {
  const [state, setState] = useState<State>({ step: 'pick' })
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function run(list: FileList | null) {
    if (!list?.length) return
    setError(null)
    setState({ step: 'work', done: 0, total: 0 })
    const sources: Source[] = []
    try {
      for (const f of Array.from(list)) {
        if (isZip(f)) sources.push(...await readZip(f))
        else if (isImageEntry(f.name)) sources.push({ path: f.name, blob: f })
      }
    } catch {
      setState({ step: 'pick' })
      setError('Zip-filen gick inte att öppna. Är den hel? Prova att ladda ner den igen.')
      return
    }
    const { keep, skipped } = pickOnePerPhoto(sources.map(s => s.path))
    if (keep.length === 0) {
      setState({ step: 'pick' })
      setError('Hittade inga bilder. Zip-filen ska innehålla JPG- eller PNG-bilder.')
      return
    }
    const byPath = new Map(sources.map(s => [s.path, s.blob]))
    const seen: string[] = []
    const failed: string[] = []
    let created = 0, dupes = skipped
    setState({ step: 'work', done: 0, total: keep.length })
    for (const [i, path] of keep.entries()) {
      const blob = byPath.get(path)!
      try {
        const fp = await fingerprint(blob)
        if (seen.some(s => hashDistance(s, fp) <= 4)) { dupes++ }
        else {
          seen.push(fp)
          const imageId = await saveImage(blob)
          const g = guessFromFileName(path, created + 1, knownBrands)
          await saveItem({
            brand: g.brand, model: g.model, category: g.category, colors: g.colors, size: '', fit: null, condition: null,
            purchasePrice: null, resaleValue: null, purchaseDate: null, tags: [IMPORT_TAG], notes: '', imageId,
          })
          created++
        }
      } catch {
        failed.push(path.split('/').pop() ?? path)
      }
      setState({ step: 'work', done: i + 1, total: keep.length })
    }
    setState({ step: 'done', created, dupes, failed })
  }

  if (state.step === 'work') {
    const pct = state.total ? Math.round((state.done / state.total) * 100) : 0
    return (
      <div className="p-5 md:p-7 space-y-4" aria-live="polite">
        <p className="text-[17px]">{state.total ? `Skapar plagg ${state.done} av ${state.total}…` : 'Packar upp…'}</p>
        <div className="h-1.5 rounded-full bg-kraft overflow-hidden">
          <div className="h-full bg-ink transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-[14px] text-muted">Låt sidan vara öppen tills det är klart.</p>
      </div>
    )
  }

  if (state.step === 'done') {
    return (
      <div className="p-5 md:p-7 space-y-5">
        <p className="font-display text-[28px] leading-tight">{state.created === 1 ? '1 plagg skapat' : `${state.created} plagg skapade`}</p>
        <ul className="text-[15px] text-ink-soft space-y-1">
          {state.dupes > 0 && <li>{state.dupes} dubbletter hoppades över (samma bild i flera format).</li>}
          {state.failed.length > 0 && <li>{state.failed.length} bilder gick inte att läsa: {state.failed.slice(0, 5).join(', ')}{state.failed.length > 5 ? ' …' : ''}</li>}
          <li>De är märkta <span className="text-ink">”{IMPORT_TAG}”</span>. Märkningen försvinner när du sparar plagget med dina uppgifter.</li>
        </ul>
        <div className="flex gap-3">
          <button onClick={onShow} className="rounded-full bg-ink text-paper px-5 py-2.5 text-[15px]">Visa och fyll i</button>
          <button onClick={() => setState({ step: 'pick' })} className="rounded-full border border-kraft-dark px-5 py-2.5 text-[15px]">Importera fler</button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-5 md:p-7 space-y-5">
      <p className="text-[15.5px] text-ink-soft max-w-[52ch]">
        Välj en zip-fil med bilder, eller flera bilder på en gång. Varje bild blir ett plagg som du sedan fyller i.
        Finns samma bild som både PNG och JPG skapas bara ett plagg.
      </p>
      <button onClick={() => fileRef.current?.click()}
        className="w-full rounded-2xl border-2 border-dashed border-kraft-dark hover:border-ink py-10 text-center">
        <span className="block text-[17px]">Välj zip-fil eller bilder</span>
        <span className="block text-[13.5px] text-muted mt-1">På iPhone: tryck, välj ”Bläddra” och hitta filen i Hämtade filer</span>
      </button>
      <input ref={fileRef} type="file" multiple className="hidden"
        accept=".zip,application/zip,application/x-zip-compressed,image/*"
        onChange={e => { run(e.target.files); e.target.value = '' }} />
      {error && <p role="alert" className="text-stamp text-[14.5px]">{error}</p>}
    </div>
  )
}
