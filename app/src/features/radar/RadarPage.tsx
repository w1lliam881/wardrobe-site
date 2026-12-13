import { useMemo, useState } from 'react'
import { deleteRadar, saveItem, saveRadar, setSetting, useImageUrl, useItems, useOutfits, useRadar, useSetting, useWearLogs } from '../../db/repo'
import { budgetState, interestProfile, type BudgetState } from '../../lib/budget'
import { formatSEK, localDate } from '../../lib/format'
import { evaluateCandidate, type Evaluation, type Verdict } from '../../lib/radar'
import { CATEGORY_COLORS, type Item, type RadarItem } from '../../lib/types'
import { PageHeader } from '../../ui/PageHeader'
import { Sheet } from '../../ui/Sheet'
import { Silhouette } from '../../ui/Silhouette'
import { ItemImage } from '../wardrobe/ItemImage'
import { Assessment } from './Assessment'
import { ImportError, importVinted, type Imported } from './importVinted'
import { RadarForm } from './RadarForm'
import { VERDICT } from './verdict'

type Panel = { kind: 'new'; imported?: Imported } | { kind: 'edit'; item: RadarItem } | null

export function RadarPage() {
  const items = useItems() ?? []
  const outfits = useOutfits() ?? []
  const wearLogs = useWearLogs()
  const radar = useRadar()
  const budgetSetting = useSetting('monthlyBudget')
  const today = localDate()
  const [panel, setPanel] = useState<Panel>(null)
  const [showDone, setShowDone] = useState(false)

  const budget = budgetState(budgetSetting ? Number(budgetSetting) : null, items, today)
  const ctx = useMemo(() => ({ items, wearLogs, outfits, today, budget }), [items, wearLogs, outfits, today, budget?.monthly, budget?.spent])
  const watching = radar.filter(r => r.status === 'watching').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const done = radar.filter(r => r.status !== 'watching').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const evals = useMemo(() => new Map(watching.map(r => [r.id, evaluateCandidate({ candidate: r, ...ctx })])), [watching, ctx])
  const tally = (v: Verdict) => [...evals.values()].filter(e => e.verdict === v).length
  const sum = [...evals.values()].reduce((s, e) => s + (e.cost ?? 0), 0)
  const saved = done.filter(r => r.status === 'dropped').reduce((s, r) => s + (r.price ?? 0), 0)
  const order = [...radar].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const profile = interestProfile(radar)
  const knownBrands = [...new Set(items.map(i => i.brand).filter(Boolean))]

  return (
    <div className="px-5 md:px-10 lg:px-14 max-w-[1400px]">
      <PageHeader title="Radar" right={<span>{watching.length} på radarn</span>}
        intro="Klistra in en Vinted-länk – eller lägg in något du sett i en butik. Stylisten bedömer det ärligt mot det du redan äger och din budget." />

      <PasteBox knownBrands={knownBrands} onImported={imp => setPanel({ kind: 'new', imported: imp })} onManual={() => setPanel({ kind: 'new' })} />

      <div className="mt-8 grid gap-6 md:grid-cols-[1.2fr_1fr] items-start">
        <BudgetBar budget={budget} />
        {profile.count >= 3 && <Profile p={profile} />}
      </div>

      {watching.length > 0 && (
        <div className="mt-8 grid grid-cols-[1fr_1fr_1fr_1.7fr] border-y border-kraft-dark divide-x divide-kraft-dark text-center">
          {(['köp', 'vänta', 'skippa'] as Verdict[]).map(v => (
            <div key={v} className="py-3"><div className="font-display text-3xl" style={{ color: VERDICT[v].color }}>{tally(v)}</div><div className="label text-[9px] text-muted">{VERDICT[v].label}</div></div>
          ))}
          <div className="py-3"><div className="font-display text-xl sm:text-3xl leading-9 sm:leading-normal whitespace-nowrap">{formatSEK(sum)}</div><div className="label text-[9px] text-muted">om du köpte allt</div></div>
        </div>
      )}

      {watching.length === 0 ? (
        <p className="py-10 text-ink-soft max-w-lg">Radarn är tom. Ser du något du vill ha – klistra in länken ovan innan du köper.</p>
      ) : (
        <ol className="mt-8 grid gap-7 md:gap-9 lg:grid-cols-2">
          {watching.map((r, n) => <Ticket key={r.id} r={r} e={evals.get(r.id)!} n={order.indexOf(r) + 1} items={items} onEdit={() => setPanel({ kind: 'edit', item: r })} today={today} index={n} />)}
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
                  <span className="stamp text-[11.5px]" style={{ color: r.status === 'bought' ? 'var(--v-kop)' : 'var(--color-muted)' }}>{r.status === 'bought' ? 'Köpt' : 'Släppt'}</span>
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

      <Sheet open={panel !== null} onClose={() => setPanel(null)} wide
        title={panel?.kind === 'edit' ? 'Redigera spaning' : panel?.imported ? 'Bedömning av annonsen' : 'Ny spaning'}>
        {panel && <RadarForm key={panel.kind === 'edit' ? panel.item.id : panel.imported?.draft.url ?? 'new'} ctx={ctx}
          item={panel.kind === 'edit' ? panel.item : undefined}
          initial={panel.kind === 'new' ? panel.imported?.draft : undefined}
          guessed={panel.kind === 'new' ? panel.imported?.guessed : undefined}
          warning={panel.kind === 'new' ? panel.imported?.warning : undefined}
          onDone={() => setPanel(null)} />}
      </Sheet>
    </div>
  )
}

function PasteBox({ knownBrands, onImported, onManual }: { knownBrands: string[]; onImported: (i: Imported) => void; onManual: () => void }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const canPaste = typeof navigator !== 'undefined' && !!navigator.clipboard?.readText

  async function go(value = text) {
    if (!value.trim()) { setError('Klistra in en länk först.'); return }
    setBusy(true); setError(null)
    try { onImported(await importVinted(value, knownBrands)); setText('') }
    catch (e) { setError(e instanceof ImportError ? e.message : 'Något gick fel. Försök igen.') }
    finally { setBusy(false) }
  }

  return (
    <section aria-label="Bedöm en annons" className="relative bg-card rounded-[28px] p-5 md:p-7 shadow-[var(--lift)]">
      <label htmlFor="vinted-link" className="font-display font-bold text-2xl md:text-3xl leading-tight block">Bedöm en annons</label>
      <p className="mt-1 text-[14px] text-ink-soft">Kopiera länken i Vinted (Dela → Kopiera länk) och klistra in den här.</p>
      <form onSubmit={e => { e.preventDefault(); go() }} className="mt-4 flex flex-col sm:flex-row gap-2">
        <input id="vinted-link" value={text} onChange={e => setText(e.target.value)} inputMode="url" autoComplete="off" placeholder="https://www.vinted.se/items/…"
          className="flex-1 min-w-0 rounded-full bg-paper px-5 py-3 text-[16px] outline-none focus:ring-2 focus:ring-brass placeholder:text-muted/80" />
        <div className="flex gap-2">
          {canPaste && (
            <button type="button" disabled={busy} onClick={async () => { try { const t = await navigator.clipboard.readText(); setText(t); go(t) } catch { setError('Kunde inte läsa urklipp – klistra in i fältet i stället.') } }}
              className="rounded-full px-5 py-3 text-[14.5px] font-semibold bg-kraft hover:bg-kraft-dark/60 disabled:opacity-40">Klistra in</button>
          )}
          <button disabled={busy} className="flex-1 sm:flex-none rounded-full px-7 py-3 text-[14.5px] font-semibold bg-brass text-paper hover:brightness-105 disabled:opacity-60">{busy ? 'Läser annonsen…' : 'Bedöm'}</button>
        </div>
      </form>
      {error && <p role="alert" className="mt-2 text-stamp text-sm">{error}</p>}
      <button onClick={onManual} className="mt-3 text-[13px] text-ink-soft underline decoration-kraft-dark underline-offset-2 hover:text-stamp">Eller lägg in något utan länk</button>
    </section>
  )
}

function BudgetBar({ budget }: { budget: BudgetState | null }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(budget ? String(budget.monthly) : '')
  const save = async () => { const n = Math.round(Number(value.replace(/\s/g, ''))); await setSetting('monthlyBudget', n > 0 ? String(n) : null); setEditing(false) }

  if (editing || !budget) return (
    <form onSubmit={e => { e.preventDefault(); save() }} className="rounded-3xl bg-card p-5 shadow-[var(--lift)]">
      <label className="block">
        <span className="font-display text-xl">Budget för kläder per månad</span>
        <span className="block text-[13px] text-ink-soft">Köp under månaden räknas från inköpsdatumet på plaggen.</span>
        <span className="mt-3 flex items-center gap-2">
          <input inputMode="numeric" value={value} onChange={e => setValue(e.target.value)} placeholder="t.ex. 1500" className="w-32 bg-transparent border-b border-kraft-dark py-1 text-[18px] outline-none tabular-nums" />
          <span className="text-ink-soft">kr</span>
          <button className="ml-auto label px-4 py-2 bg-ink text-paper hover:bg-stamp rounded-full">Spara</button>
          {budget && <button type="button" onClick={() => setEditing(false)} className="label px-2 py-2 text-muted">Avbryt</button>}
        </span>
      </label>
    </form>
  )
  const pct = Math.min(100, Math.max(0, (budget.spent / budget.monthly) * 100))
  return (
    <section aria-label="Budget">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display font-bold text-xl capitalize">Budget, {budget.month}</h2>
        <button onClick={() => { setValue(String(budget.monthly)); setEditing(true) }} className="label text-[10px] text-muted hover:text-stamp">Ändra</button>
      </div>
      <div className="mt-2 h-3 bg-kraft rounded-full overflow-hidden" role="img" aria-label={`${formatSEK(budget.spent)} av ${formatSEK(budget.monthly)} använt`}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: budget.left < 0 ? 'var(--v-skippa)' : 'var(--color-brass)' }} />
      </div>
      <p className="mt-1.5 text-[14px] text-ink-soft tabular-nums">
        {budget.left >= 0 ? <><span className="text-ink font-medium">{formatSEK(budget.left)} kvar</span> av {formatSEK(budget.monthly)} · {formatSEK(budget.spent)} handlat</>
          : <><span className="text-stamp font-medium">{formatSEK(-budget.left)} över</span> budgeten på {formatSEK(budget.monthly)}</>}
      </p>
    </section>
  )
}

function Profile({ p }: { p: ReturnType<typeof interestProfile> }) {
  const list = (xs: [string, number][]) => xs.map(([k]) => k.toLocaleLowerCase('sv-SE')).join(', ')
  return (
    <section aria-label="Det du spanar på" className="border-l-2 border-stamp pl-4">
      <h2 className="font-display text-xl">Det du spanar på</h2>
      <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">
        Mest <span className="text-ink">{list(p.categories)}</span>{p.colors.length > 0 && <>, oftast i <span className="text-ink">{list(p.colors)}</span></>}.
        {p.brands.length > 0 && <> Märken som återkommer: <span className="text-ink">{p.brands.map(([b, n]) => (n > 1 ? `${b} ×${n}` : b)).join(', ')}</span>.</>}
        {p.avgPrice != null && <> Snittpris {formatSEK(p.avgPrice)}.</>}
        {(p.dropped > 0 || p.bought > 0) && <> Du har släppt {p.dropped} och köpt {p.bought}.</>}
      </p>
    </section>
  )
}

function Ticket({ r, e, n, items, onEdit, today, index }: { r: RadarItem; e: Evaluation; n: number; items: Item[]; onEdit: () => void; today: string; index: number }) {
  const url = useImageUrl(r.imageId, 'thumb')
  const partners = e.partners.map(id => items.find(i => i.id === id)).filter((i): i is Item => !!i).slice(0, 6)
  const [confirm, setConfirm] = useState(false)

  async function bought() {
    await saveItem({ brand: r.brand, model: r.model, category: r.category, size: r.size ?? '', colors: r.colors, fit: null, condition: r.condition ?? (r.source === 'vinted' ? null : 'Ny'),
      purchasePrice: e.cost ?? r.price, resaleValue: null, purchaseDate: today, tags: r.source === 'vinted' ? ['vinted', 'second hand'] : [], notes: r.notes, imageId: r.imageId })
    await saveRadar({ ...r, status: 'bought' })
  }

  return (
    <li className="ticket min-w-0 relative pl-6 pr-5 py-5 md:pl-8 md:pr-7 md:py-6 shadow-[var(--lift)]" style={{ rotate: `${index % 2 ? 0.4 : -0.4}deg` }}>
      <div className="absolute left-[14px] top-3 bottom-3 border-l border-dashed border-ink/20" aria-hidden />
      <div className="flex flex-wrap gap-x-3 justify-between label text-[9px] text-muted">
        <span>Spaning {String(n).padStart(2, '0')}{r.source === 'vinted' && <span style={{ color: 'var(--vinted)' }}> · Vinted</span>}</span>
        <span>{e.daysOnRadar === 0 ? 'Tillagd idag' : `${e.daysOnRadar} ${e.daysOnRadar === 1 ? 'dag' : 'dagar'} på radarn`}</span>
      </div>
      <div className="mt-3 flex gap-4 md:gap-6">
        <div className="w-20 min-[370px]:w-24 md:w-28 shrink-0 aspect-[4/5] overflow-hidden" style={{ background: CATEGORY_COLORS[r.category].tag }}>
          {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <Silhouette category={r.category} color={r.colors[0]} className="h-full w-full p-2" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="label text-[10px] text-ink-soft truncate">{r.brand}</div>
          <h3 className="font-display text-2xl md:text-[28px] leading-[1.05]">{r.model}</h3>
          <div className="mt-1 text-[14px] text-ink-soft">{[r.size && `Stl ${r.size}`, r.condition, r.category].filter(Boolean).join(' · ')}</div>
          <div className="mt-1 font-display text-xl">{formatSEK(e.cost ?? r.price)}{!!r.extraCost && <span className="text-[13px] font-sans text-muted"> inkl. avgift och frakt</span>}</div>
        </div>
      </div>
      <div className="mt-5"><Assessment e={e} price={null} extra={null} compact /></div>
      {e.budgetAfter != null && <p className={`mt-3 text-[13px] tabular-nums ${e.budgetAfter < 0 ? 'text-stamp' : 'text-ink-soft'}`}>Kvar i budgeten efter köp: {formatSEK(e.budgetAfter)}</p>}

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
          ? <button onClick={() => setConfirm(true)} className="label px-4 py-2.5 bg-ink text-paper hover:bg-stamp rounded-full">Jag köpte den</button>
          : <button onClick={bought} className="label px-4 py-2.5 bg-[var(--v-kop)] text-paper rounded-full">Lägg in i garderoben ✓</button>}
        <button onClick={() => saveRadar({ ...r, status: 'dropped' })} className="label px-4 py-2.5 border border-ink hover:bg-ink hover:text-paper rounded-full">Släpp den</button>
        <button onClick={onEdit} className="label px-3 py-2.5 text-muted hover:text-stamp">Redigera</button>
        {r.url && /^https?:\/\//.test(r.url) && <a href={r.url} target="_blank" rel="noreferrer noopener" className="label px-3 py-2.5 text-muted hover:text-stamp ml-auto">{r.source === 'vinted' ? 'Öppna på Vinted' : 'Butiken'} ↗</a>}
      </div>
    </li>
  )
}

