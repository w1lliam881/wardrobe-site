/**
 * Reads one Vinted listing that the user pasted (like a link preview) and returns the details the app needs.
 *   GET /api/vinted?url=https://www.vinted.se/items/123-...   → listing JSON
 *   GET /api/vinted?image=https://images1.vinted.net/...      → the listing photo (so the app can store it)
 * Only Vinted item pages and Vinted image hosts are fetched.
 */

const PAGE_HOST = /^(?:www\.)?vinted\.(?:se|com|fr|de|nl|be|es|it|pl|cz|lt|lu|at|dk|fi|pt|sk|hu|ro|co\.uk|ie|gr|hr)$/
const IMAGE_HOST = /^images\d*\.vinted\.net$/
const UA = 'Mozilla/5.0 (compatible; Garderoben/1.0; personal link preview)'

export interface Listing {
  ok: boolean
  reason?: string
  title?: string
  brand?: string
  /** Asking price in the buyer's currency (SEK on vinted.se). */
  price?: number | null
  currency?: string
  /** Vinted's buyer protection fee and the cheapest shipping, when the page shows them. */
  buyerFee?: number | null
  shipping?: number | null
  /** Price + fee + shipping. */
  totalPrice?: number | null
  category?: string
  size?: string
  condition?: string
  color?: string
  description?: string
  images?: string[]
}

const decode = (s: string) => s
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/\\\//g, '/').trim()
const num = (s: string | undefined | null) => {
  if (s == null) return null
  const n = Number(String(s).replace(/\s/g, '').replace(',', '.').replace(/[^\d.]/g, ''))
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null
}
const meta = (html: string, prop: string) =>
  html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`, 'i'))?.[1]
  ?? html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, 'i'))?.[1]

const CONDITION_URL: Record<string, string> = { NewCondition: 'Ny', DamagedCondition: 'Sliten' }

/** Pulls listing details out of a Vinted item page: JSON-LD, embedded app data and Open Graph tags, whichever exist. */
export function parseListing(html: string): Listing {
  const out: Listing = { ok: false }
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1])
      const nodes = (Array.isArray(data) ? data : data['@graph'] ?? [data]) as Record<string, unknown>[]
      const p = nodes.find(n => String(n['@type']).includes('Product'))
      if (!p) continue
      const offers = (Array.isArray(p.offers) ? p.offers[0] : p.offers) as Record<string, unknown> | undefined
      const brand = p.brand as { name?: string } | string | undefined
      out.title ??= p.name as string
      out.brand ??= typeof brand === 'string' ? brand : brand?.name
      out.price ??= num(offers?.price as string)
      out.currency ??= offers?.priceCurrency as string
      out.description ??= p.description as string
      out.color ??= p.color as string
      out.size ??= p.size as string
      out.category ??= p.category as string
      const cond = String(offers?.itemCondition ?? p.itemCondition ?? '').split('/').pop()
      if (cond && CONDITION_URL[cond]) out.condition ??= CONDITION_URL[cond]
      const img = p.image
      if (img) out.images ??= (Array.isArray(img) ? img : [img]).map(i => (typeof i === 'string' ? i : (i as { url?: string }).url ?? '')).filter(Boolean)
    } catch { /* ignore broken JSON-LD */ }
  }
  // Embedded app state (JSON inside a string, so quotes are escaped). Vinted's own fields win over JSON-LD:
  // they are in the buyer's currency and carry size and condition.
  const flat = html.replace(/\\"/g, '"')
  const attr = new Map<string, string>()
  for (const m of flat.matchAll(/"code":"(\w+)","data":\{[^{}]*?"value":"([^"]{1,200})"/g)) if (!attr.has(m[1])) attr.set(m[1], decode(m[2]))
  if (attr.get('size')) out.size = attr.get('size')
  if (attr.get('status')) out.condition = attr.get('status')
  if (attr.get('brand')) out.brand = attr.get('brand')
  if (attr.get('color')) out.color = attr.get('color')
  const money = (re: RegExp) => { const m = flat.match(re); return m ? { amount: num(m[1]), currency: m[2] } : null }
  const asking = money(/"originalAskingAmount":\{"amount":"([\d.]+)","currencyCode":"(\w+)"/)
  if (asking?.amount) { out.price = asking.amount; out.currency = asking.currency }
  const fee = money(/"buyerProtection":\{"originalPrice":\{[^{}]*\},"finalPrice":\{"amount":"([\d.]+)","currencyCode":"(\w+)"/)
  const ship = money(/"shipping":\{"type":"shipping","originalPrice":\{[^{}]*\},"finalPrice":\{"amount":"([\d.]+)","currencyCode":"(\w+)"/)
  if (fee && fee.currency === out.currency) out.buyerFee = fee.amount
  if (ship && ship.currency === out.currency) out.shipping = ship.amount
  if (out.price) out.totalPrice = out.price + (out.buyerFee ?? 0) + (out.shipping ?? 0)
  const field = (k: string) => flat.match(new RegExp(`"${k}"\\s*:\\s*"([^"]{1,300})"`))?.[1]
  out.title ??= field('title') && decode(field('title')!)
  out.category ??= field('category') && decode(field('category')!)

  // Open Graph as the last resort.
  out.title ??= meta(html, 'og:title') && decode(meta(html, 'og:title')!).replace(/\s*\|\s*Vinted.*$/i, '')
  out.description ??= meta(html, 'og:description') && decode(meta(html, 'og:description')!)
  out.price ??= num(meta(html, 'product:price:amount'))
  out.currency ??= meta(html, 'product:price:currency')
  const og = meta(html, 'og:image')
  if (!out.images?.length && og) out.images = [decode(og)]
  out.images = (out.images ?? []).map(decode).filter(u => { try { return IMAGE_HOST.test(new URL(u).hostname) } catch { return false } }).slice(0, 4)
  if (out.description && out.description.length > 600) out.description = `${out.description.slice(0, 600)}…`
  out.ok = Boolean(out.title || out.price)
  if (!out.ok) out.reason = 'Hittade ingen annonsinformation på sidan.'
  return out
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': status === 200 ? 'public, s-maxage=600' : 'no-store' } })

export default {
  async fetch(request: Request): Promise<Response> {
    const q = new URL(request.url).searchParams
    const image = q.get('image')
    if (image) {
      let u: URL
      try { u = new URL(image) } catch { return json({ ok: false, reason: 'Ogiltig bildadress.' }, 400) }
      if (u.protocol !== 'https:' || !IMAGE_HOST.test(u.hostname)) return json({ ok: false, reason: 'Bara bilder från Vinted.' }, 400)
      const r = await fetch(u, { headers: { 'User-Agent': UA } }).catch(() => null)
      const type = r?.headers.get('content-type') ?? ''
      if (!r?.ok || !type.startsWith('image/')) return json({ ok: false, reason: 'Bilden kunde inte hämtas.' }, 502)
      const buf = await r.arrayBuffer()
      if (buf.byteLength > 8 * 1024 * 1024) return json({ ok: false, reason: 'Bilden är för stor.' }, 413)
      return new Response(buf, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' } })
    }

    // TEMPORARY probe for search – removed before release
    if (q.get('probe') === 'zq81') {
      const term = q.get('q') ?? 'nudie jeans'
      const out: Record<string, unknown> = {}
      const h = { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'sv-SE,sv;q=0.9' }
      const cat = await fetch(`https://www.vinted.se/catalog?search_text=${encodeURIComponent(term)}`, { headers: h }).catch(e => String(e))
      if (typeof cat !== 'string') {
        const t = await cat.text()
        out.catalog = { status: cat.status, len: t.length, items: (t.match(/\/items\/\d+/g) ?? []).length,
          snippets: [...t.matchAll(/(.{0,200}\\?"price\\?".{0,300})/g)].slice(0, 2).map(m => m[1]),
          keys: [...new Set((t.match(/\\?"(catalogItems|items|itemIds|search_correlation_id)\\?"/g) ?? []))] }
      } else out.catalog = cat
      const home = await fetch('https://www.vinted.se/', { headers: h }).catch(() => null)
      const cookies = (home?.headers.getSetCookie?.() ?? []).map(c => c.split(';')[0])
      out.homeStatus = home?.status; out.cookieNames = cookies.map(c => c.split('=')[0])
      const api = await fetch(`https://www.vinted.se/api/v2/catalog/items?search_text=${encodeURIComponent(term)}&per_page=3&order=relevance`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', Accept: 'application/json', Cookie: cookies.join('; ') },
      }).catch(e => String(e))
      if (typeof api !== 'string') out.api = { status: api.status, body: (await api.text()).slice(0, 2500) }
      else out.api = api
      return Response.json(out, { headers: { 'Cache-Control': 'no-store' } })
    }

    const raw = q.get('url')
    let u: URL
    try { u = new URL(raw ?? '') } catch { return json({ ok: false, reason: 'Ogiltig länk.' }, 400) }
    const id = u.pathname.match(/\/items\/(\d+)/)?.[1]
    if (u.protocol !== 'https:' || !PAGE_HOST.test(u.hostname) || !id) return json({ ok: false, reason: 'Bara länkar till Vinted-annonser (vinted.se/items/…).' }, 400)
    const page = await fetch(`https://${u.hostname}${u.pathname}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'sv-SE,sv;q=0.9,en;q=0.6' },
      redirect: 'follow',
    }).catch(() => null)
    if (!page) return json({ ok: false, reason: 'Vinted svarade inte.' })
    if (page.status === 404) return json({ ok: false, reason: 'Annonsen finns inte längre.' })
    if (!page.ok) return json({ ok: false, reason: `Vinted släppte inte in läsningen (${page.status}).` })
    return json(parseListing(await page.text()))
  },
}
