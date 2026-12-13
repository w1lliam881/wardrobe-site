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
  price?: number | null
  totalPrice?: number | null
  currency?: string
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

const CONDITION_URL: Record<string, string> = { NewCondition: 'Ny', UsedCondition: 'Bra', RefurbishedCondition: 'Bra', DamagedCondition: 'Sliten' }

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
      const cond = String(offers?.itemCondition ?? p.itemCondition ?? '').split('/').pop()
      if (cond && CONDITION_URL[cond]) out.condition ??= CONDITION_URL[cond]
      const img = p.image
      if (img) out.images ??= (Array.isArray(img) ? img : [img]).map(i => (typeof i === 'string' ? i : (i as { url?: string }).url ?? '')).filter(Boolean)
    } catch { /* ignore broken JSON-LD */ }
  }
  // Embedded app state (often JSON inside a string, so quotes may be escaped).
  const flat = html.replace(/\\"/g, '"')
  const field = (k: string) => flat.match(new RegExp(`"${k}"\\s*:\\s*"([^"]{1,300})"`))?.[1]
  out.title ??= field('title') && decode(field('title')!)
  out.brand ??= field('brand_title') && decode(field('brand_title')!)
  out.size ??= field('size_title') && decode(field('size_title')!)
  out.condition = out.condition && out.condition !== 'Bra' ? out.condition : (field('status') && decode(field('status')!)) || out.condition
  out.color ??= field('color1') && decode(field('color1')!)
  const total = flat.match(/"total_item_price"\s*:\s*\{[^}]*"amount"\s*:\s*"?([\d.,]+)/)
  if (total) out.totalPrice = num(total[1])
  if (out.price == null) {
    const p = flat.match(/"price"\s*:\s*\{[^}]*"amount"\s*:\s*"?([\d.,]+)/)
    if (p) out.price = num(p[1])
  }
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
    if (q.get('probe') === 'tmp-ctx') { // TEMP: remove before production
      const r = await fetch(q.get('u')!, { headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'sv-SE' } })
      const t = (await r.text()).replace(/\\"/g, '"')
      const out: Record<string, string[]> = {}
      for (const k of ['SEK', 'PLN', 'size', 'Storlek', 'converted', 'total_item_price', 'service_fee', 'shipping', 'status']) {
        out[k] = [...t.matchAll(new RegExp(`.{0,140}${k}.{0,160}`, 'g'))].slice(0, 4).map(m => m[0])
      }
      return json(out)
    }
    if (q.get('probe') === 'tmp-7f3a') { // TEMP: remove before production
      const r = await fetch('https://www.vinted.se/catalog?search_text=nudie%20jeans', { headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'sv-SE' } }).catch(e => String(e))
      if (typeof r === 'string') return json({ err: r })
      const t = await r.text()
      return json({ status: r.status, links: [...new Set(t.match(/https?:\/\/www\.vinted\.se\/items\/\d+[^"'\s<]*/g) ?? [])].slice(0, 5), rel: [...new Set(t.match(/\/items\/\d+-[a-z0-9-]+/g) ?? [])].slice(0, 5), len: t.length, head: t.slice(0, 300) })
    }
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
