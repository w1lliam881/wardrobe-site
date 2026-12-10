const sek = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 })

export function formatSEK(n: number | null): string {
  if (n === null || Number.isNaN(n)) return '–'
  return `${sek.format(n)} kr`
}

export function formatCatalogNo(n: number): string {
  return `No. ${String(n).padStart(3, '0')}`
}

export function formatDate(iso: string | null): string {
  if (!iso) return '–'
  return new Date(iso).toLocaleDateString('sv-SE', { year: 'numeric', month: 'short', day: 'numeric' })
}

/** Local calendar date (YYYY-MM-DD), not UTC – so "today" is correct after midnight in Sweden. */
export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
