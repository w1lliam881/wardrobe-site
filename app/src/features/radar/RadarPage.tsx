import { useMemo, useState } from 'react'
import { deleteRadar, saveItem, saveRadar, useImageUrl, useItems, useOutfits, useRadar, useWearLogs } from '../../db/repo'
import { formatSEK, localDate } from '../../lib/format'
import { evaluateCandidate, type Evaluation, type Verdict } from '../../lib/radar'
import { CATEGORY_COLORS, type Item, type RadarItem } from '../../lib/types'
import { PageHeader } from '../../ui/PageHeader'
import { Sheet } from '../../ui/Sheet'
import { Silhouette } from '../../ui/Silhouette'
import { ItemImage } from '../wardrobe/ItemImage'
import { RadarForm } from './RadarForm'

export const VERDICT: Record<Verdict, { label: string; color: string; rot: number; line: string }> = {
  'köp': { label: 'Köp', color: '#4a8563', rot: -8, line: 'Den gör garderoben bättre.' },
  'vänta': { label: 'Vänta', color: '#a07a1f', rot: 5, line: 'Inte än. Låt den ligga kvar.' },
  'skippa': { label: 'Skippa', color: '#c4561a', rot: -4, line: 'Du klarar dig utan den.' },
}

type Panel = { kind: 'new' } | { kind: 'edit'; item: RadarItem } | null

export function RadarPage() {
  const items = useItems() ?? []
  const outfits = useOutfits() ?? []
  const wearLogs = useWearLogs()
  const radar = useRadar()
  const today = localDate()
  const [panel, setPanel] = useState<Panel>(null)
  const [showDone, setShowDone] = useState(false)

  const watching = radar.filter(r => r.status === 'watching').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const done = radar.filter(r => r.status !== 'watching').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const evals = useMemo(() => new Map(watching.map(r => [r.id, evaluateCandidate({ candidate: r, items, wearLogs, outfits, today })])), [watching, items, wearLogs, outfits, today])
  const tally = (v: Verdict) => [...evals.values()].filter(e => e.verdict === v).length
  const sum = watching.reduce((s, r) => s + (r.price ?? 0), 0)
  const saved = done.filter(r => r.status === 'dropped').reduce((s, r) => s + (r.price ?? 0), 0)

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <PageHeader dept="05" title="Ra" accent="dar" right={<span>{watching.length} på radarn</span>}
        intro="Saker du funderar på att köpa. Stylisten bedömer varje sak ärligt mot det du redan äger: köp, vänta eller skippa." />

      {watching.length > 0 && (
        <div className="grid grid-cols-[1fr_1fr_1fr_1.7fr] border-y-2 border-ink divide-x divide-kraft-dark text-center">
          {(['köp', 'vänta', 'skippa'] as Verdict[]).map(v => (
            <div key={v} className="py-3"><div className="font-display text-3xl" style={{ color: VERDICT[v].color }}>{tally(v)}</div><div className="label text-[9px] text-muted">{VERDICT[v].label}</div></div>
          ))}
          <div className="py-3"><div className="font-display text-xl sm:text-3xl leading-9 sm:leading-normal whitespace-nowrap">{formatSEK(sum)}</div><div className="label text-[9px] text-muted">om du köpte allt</div></div>
        </div>
      )}

      {watching.length === 0 ? (
        <div className="py-14 max-w-lg">
          <p className="font-display text-3xl italic">Radarn är tom.</p>
          <p className="mt-2 text-ink-soft">Ser du något du vill ha? Lägg in det här innan du köper – så får du veta om det passar med resten.</p>
          <button onClick={() => setPanel({ kind: 'new' })} className="mt-6 label px-6 py-3.5 bg-ink text-paper hover:bg-stamp">Lägg till en spaning</button>
        </div>
      ) : (
        <ol className="mt-8 grid gap-7 md:gap-9 lg:grid-cols-2">
          {watching.map((r, n) => <Ticket key={r.id} r={r} e={evals.get(r.id)!} n={[...radar].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).indexOf(r) + 1} items={items} onEdit={() => setPanel({ kind: 'edit', item: r })} today={today} index={n} />)}
        </ol>
      )}

      {done.length > 0 && (
        <section className="mt-14 border-t border-kraft-dark pt-4">
          <button onClick={() => setShowDone(!showDone)} aria-expanded={showDone} className="w-full flex items-baseline justify-between">
            <span className="font-display text-2xl">Avgjorda <span className="text-muted">({done.length})</span></span>
            <span className="label text-muted">{saved > 0 ? `${formatSEK(saved)} inte spenderat` : ''} {showDone ? '–' : '+'}</span>
          </button>
          {showDone && (
            <ul className="mt-3 divide-y divide-dashed divide-ink/15">
              {done.map(r => (
                <li key={r.id} className="py-2.5 flex items-center gap-3">
                  <span className="stamp text-[9px]" style={{ color: r.status === 'bought' ? '#4a8563' : '#6c6c6c' }}>{r.status === 'bought' ? 'Köpt' : 'Släppt'}</span>
                  <span className="flex-1 min-w-0 truncate font-display text-lg">{r.model || r.brand}</span>
                  <span className="label text-[10px] text-muted">{formatSEK(r.price)}</span>
                  <button onClick={() => saveRadar({ ...r, status: 'watching' })} className="label text-[10px] px-2 py-1 hover:text-stamp">Tillbaka</button>
                  <button onClick={() => deleteRadar(r.id)} className="label text-[10px] px-2 py-1 text-muted hover:text-stamp" aria-label={`Radera ${r.model}`}>✕</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <button onClick={() => setPanel({ kind: 'new' })} aria-label="Lägg till spaning"
        className="fixed z-40 right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-10 md:right-10 h-16 w-16 rounded-full bg-stamp text-paper shadow-[0_5px_0_#9a440c,0_12px_24px_rgb(0_0_0/.15)] active:translate-y-1 active:shadow-[0_2px_0_#9a440c] transition-all grid place-items-center rotate-[-8deg] hover:rotate-0">
        <span className="font-display text-3xl leading-none -mt-1">+</span>
      </button>

      <Sheet open={panel !== null} onClose={() => setPanel(null)} title={panel?.kind === 'edit' ? 'Redigera spaning' : 'Ny spaning'}>
        {panel && <RadarForm key={panel.kind === 'edit' ? panel.item.id : 'new'} item={panel.kind === 'edit' ? panel.item : undefined} onDone={() => setPanel(null)} />}
      </Sheet>
    </div>
  )
}

function Ticket({ r, e, n, items, onEdit, today, index }: { r: RadarItem; e: Evaluation; n: number; items: Item[]; onEdit: () => void; today: string; index: number }) {
  const url = useImageUrl(r.imageId, 'thumb')
  const v = VERDICT[e.verdict]
  const partners = e.partners.map(id => items.find(i => i.id === id)).filter((i): i is Item => !!i).slice(0, 6)
  const [confirm, setConfirm] = useState(false)

  async function bought() {
    await saveItem({ brand: r.brand, model: r.model, category: r.category, size: '', colors: r.colors, fit: null, condition: 'Ny', purchasePrice: r.price, resaleValue: null, purchaseDate: today, tags: [], notes: r.notes, imageId: r.imageId })
    await saveRadar({ ...r, status: 'bought' })
  }

  return (
    <li className="ticket min-w-0 relative pl-6 pr-5 py-5 md:pl-8 md:pr-7 md:py-6 shadow-[0_14px_24px_-18px_rgb(40_40_30/.5)]" style={{ rotate: `${index % 2 ? 0.4 : -0.4}deg` }}>
      <div className="absolute left-[14px] top-3 bottom-3 border-l border-dashed border-ink/20" aria-hidden />
      <div className="flex flex-wrap gap-x-3 justify-between label text-[9px] text-muted">
        <span>Spaning {String(n).padStart(2, '0')}</span>
        <span>{e.daysOnRadar === 0 ? 'Tillagd idag' : `${e.daysOnRadar} ${e.daysOnRadar === 1 ? 'dag' : 'dagar'} på radarn`}</span>
      </div>
      <div className="mt-3 flex gap-4 md:gap-6">
        <div className="w-20 min-[370px]:w-28 md:w-36 shrink-0 aspect-[4/5] p-2" style={{ background: CATEGORY_COLORS[r.category].tag }}>
          {url ? <img src={url} alt="" className="h-full w-full object-contain" /> : <Silhouette category={r.category} color={r.colors[0]} className="h-full w-full" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="label text-[10px] text-ink-soft">{r.brand}</div>
          <h3 className="font-display text-2xl md:text-3xl leading-[1.05]">{r.model}</h3>
          <div className="mt-1 font-display text-xl">{formatSEK(r.price)}</div>
          <div className="mt-3 flex items-center gap-3">
            <span key={e.verdict} className="verdict stamp-hit text-[28px] min-[370px]:text-[34px] md:text-[42px]" style={{ color: v.color, rotate: `${v.rot}deg` }}>{v.label}</span>
          </div>
          <p className="mt-2 font-display italic text-ink-soft leading-snug">{v.line}</p>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-3 border-y border-ink/80 divide-x divide-kraft-dark text-center">
        <div className="py-2"><dt className="label text-[8px] text-muted">Nya kombos</dt><dd className="font-display text-xl">{e.newCombos}</dd></div>
        <div className="py-2"><dt className="label text-[8px] text-muted">Dubbletter</dt><dd className="font-display text-xl">{e.duplicates.length}</dd></div>
        <div className="py-2"><dt className="label text-[8px] text-muted">Per användning</dt><dd className="font-display text-xl">{e.estCpw === null ? '–' : `≈${formatSEK(e.estCpw)}`}</dd></div>
      </dl>

      <ul className="mt-4 space-y-1.5">
        {e.reasons.map(t => <li key={t} className="flex gap-2 text-[14px] leading-snug text-ink-soft"><span className="mt-[1px]" style={{ color: v.color }}>—</span><span>{t}</span></li>)}
      </ul>

      {partners.length > 0 && (
        <div className="mt-4">
          <div className="label text-[9px] text-muted">Går ihop med</div>
          <ul className="mt-1.5 flex gap-1.5">
            {partners.map(i => <li key={i.id} className="h-11 w-11 p-1" style={{ background: CATEGORY_COLORS[i.category].tag }} title={i.model}><ItemImage item={i} size="thumb" className="h-full w-full" /></li>)}
          </ul>
        </div>
      )}
      {r.notes && <p className="mt-4 font-display italic text-ink-soft border-l-2 border-kraft-dark pl-3">”{r.notes}”</p>}

      <div className="mt-5 flex flex-wrap gap-2">
        {!confirm
          ? <button onClick={() => setConfirm(true)} className="label px-4 py-2.5 bg-ink text-paper hover:bg-stamp">Jag köpte den</button>
          : <button onClick={bought} className="label px-4 py-2.5 bg-[#4a8563] text-paper">Lägg in i garderoben ✓</button>}
        <button onClick={() => saveRadar({ ...r, status: 'dropped' })} className="label px-4 py-2.5 border border-ink hover:bg-ink hover:text-paper">Släpp den</button>
        <button onClick={onEdit} className="label px-3 py-2.5 text-muted hover:text-stamp">Redigera</button>
        {r.url && /^https?:\/\//.test(r.url) && <a href={r.url} target="_blank" rel="noreferrer noopener" className="label px-3 py-2.5 text-muted hover:text-stamp ml-auto">Butiken ↗</a>}
      </div>
    </li>
  )
}
