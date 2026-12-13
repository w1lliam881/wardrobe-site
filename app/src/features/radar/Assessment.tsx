import { formatSEK } from '../../lib/format'
import type { Evaluation } from '../../lib/radar'
import { VERDICT } from './verdict'

/** The verdict block: stamp, what it costs, what is left of the budget, and why. */
export function Assessment({ e, price, extra, compact }: { e: Evaluation; price: number | null; extra: number | null | undefined; compact?: boolean }) {
  const v = VERDICT[e.verdict]
  return (
    <div>
      <div className="flex items-center gap-4">
        <span key={e.verdict} className={`verdict stamp-hit ${compact ? 'text-[34px]' : 'text-[40px] md:text-[48px]'}`} style={{ color: v.color, rotate: `${v.rot}deg` }}>{v.label}</span>
        <p className="font-display italic text-lg leading-snug text-ink-soft">{v.line}</p>
      </div>
      {price != null && (
        <dl className="mt-5 text-[14px]">
          <div className="flex items-baseline"><dt className="text-ink-soft">Pris</dt><span className="dotted-leader" /><dd className="tabular-nums">{formatSEK(price)}</dd></div>
          {!!extra && <div className="flex items-baseline"><dt className="text-ink-soft">Avgift och frakt</dt><span className="dotted-leader" /><dd className="tabular-nums">{formatSEK(extra)}</dd></div>}
          <div className="flex items-baseline font-medium border-t border-ink mt-1 pt-1"><dt>Totalt</dt><span className="dotted-leader" /><dd className="tabular-nums">{formatSEK(e.cost)}</dd></div>
          {e.budgetAfter != null && (
            <div className="flex items-baseline mt-1"><dt className="text-ink-soft">Kvar i budgeten efteråt</dt><span className="dotted-leader" />
              <dd className={`tabular-nums ${e.budgetAfter < 0 ? 'text-stamp font-medium' : ''}`}>{formatSEK(e.budgetAfter)}</dd></div>
          )}
        </dl>
      )}
      <dl className="mt-4 grid grid-cols-3 border-y border-ink/80 divide-x divide-kraft-dark text-center">
        <div className="py-2"><dt className="label text-[8px] text-muted">Nya kombos</dt><dd className="font-display text-xl">{e.newCombos}</dd></div>
        <div className="py-2"><dt className="label text-[8px] text-muted">Dubbletter</dt><dd className="font-display text-xl">{e.duplicates.length}</dd></div>
        <div className="py-2"><dt className="label text-[8px] text-muted">Per användning</dt><dd className="font-display text-xl">{e.estCpw === null ? '–' : `≈${formatSEK(e.estCpw)}`}</dd></div>
      </dl>
      <ul className="mt-4 space-y-1.5">
        {e.reasons.map(t => <li key={t} className="flex gap-2 text-[14px] leading-snug text-ink-soft"><span className="mt-[1px]" style={{ color: v.color }}>—</span><span>{t}</span></li>)}
      </ul>
    </div>
  )
}
