import { describe, expect, it } from 'vitest'
import { parseListing } from '../../api/vinted'

describe('parseListing', () => {
  it('prefers Vinted\'s own fields (buyer currency, size, condition, fees) over JSON-LD', () => {
    const app = JSON.stringify({ attributes: [
      { code: 'brand', data: { id: '1', title: 'Varumärke', value: 'Nudie Jeans' }, type: 'favouritable' },
      { code: 'size', data: { id: 1233, title: 'Storlek', value: '48 | W32' }, type: 'faq' },
      { code: 'status', data: { id: 50, title: 'Skick', value: 'Mycket bra' }, type: 'faq' },
    ], pricingServices: { services: {
      buyerProtection: { originalPrice: { amount: '32.92', currencyCode: 'SEK' }, finalPrice: { amount: '32.92', currencyCode: 'SEK' } },
      shipping: { type: 'shipping', originalPrice: { amount: '52.85', currencyCode: 'SEK' }, finalPrice: { amount: '52.85', currencyCode: 'SEK' } } },
      originalAskingAmount: { amount: '508.31', currencyCode: 'SEK' }, sellerOriginalAskingAmount: { amount: '199', currencyCode: 'PLN' } } })
    const html = `<html><head>
      <meta property="og:title" content="Nudie Jeans Grim Tim | Vinted">
      <script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Nudie Jeans Grim Tim","brand":{"@type":"Brand","name":"Nudie Jeans"},"category":"Herr Raka jeans","color":"Blå",
        "offers":{"@type":"Offer","price":199,"priceCurrency":"PLN","itemCondition":"UsedCondition"},"image":"https://images1.vinted.net/t/abc/f800/1.webp?s=x"}</script>
      <script>self.__next_f.push([1,${JSON.stringify(app)}])</script>
      </head></html>`
    const l = parseListing(html)
    expect(l).toMatchObject({ ok: true, title: 'Nudie Jeans Grim Tim', brand: 'Nudie Jeans', price: 508, currency: 'SEK', buyerFee: 33, shipping: 53,
      totalPrice: 594, size: '48 | W32', condition: 'Mycket bra', color: 'Blå', category: 'Herr Raka jeans' })
    expect(l.images).toEqual(['https://images1.vinted.net/t/abc/f800/1.webp?s=x'])
  })
  it('falls back to Open Graph and drops foreign image hosts', () => {
    const l = parseListing(`<meta property="og:title" content="Arket overshirt | Vinted"><meta property="product:price:amount" content="250,00"><meta property="og:image" content="https://evil.example/x.jpg">`)
    expect(l).toMatchObject({ ok: true, title: 'Arket overshirt', price: 250, images: [] })
  })
  it('reports when nothing was found', () => {
    expect(parseListing('<html>captcha</html>')).toMatchObject({ ok: false })
  })
})
