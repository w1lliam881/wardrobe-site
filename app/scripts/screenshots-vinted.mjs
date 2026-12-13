// Radar with a pasted Vinted link. The /api function only runs on Vercel, so it is mocked here.
import { chromium, devices } from 'playwright'
import { mkdirSync, readFileSync } from 'node:fs'
const url = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? 'screenshots'
const photo = process.argv[4]
mkdirSync(out, { recursive: true })
const listing = { ok: true, title: 'Nudie Jeans Grim Tim Deep Shade', brand: 'Nudie Jeans', price: 508, currency: 'SEK', buyerFee: 33, shipping: 53, totalPrice: 594,
  size: '48 | W32', condition: 'Mycket bra', color: 'Blå', category: 'Herr Raka jeans', images: ['https://images1.vinted.net/t/x/f800/1.webp'] }
const browser = await chromium.launch()
async function run(name, opts) {
  const ctx = await browser.newContext(opts)
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/api/vinted?url=*', r => r.fulfill({ json: listing }))
  await page.route('**/api/vinted?image=*', r => photo ? r.fulfill({ body: readFileSync(photo), contentType: 'image/jpeg' }) : r.abort())
  await page.goto(`${url}/?demo#/radar`); await page.waitForSelector('text=Bedöm en annons')
  await page.getByPlaceholder('t.ex. 1500').fill('2000'); await page.getByRole('button', { name: 'Spara' }).click()
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400)
  await page.screenshot({ path: `${out}/${name}-v1-radar.png` })
  await page.locator('#vinted-link').fill('Kolla in det här! https://www.vinted.se/items/11200592223-nudie-jeans-grim-tim-deep-shade?referrer=catalog')
  await page.getByRole('button', { name: 'Bedöm', exact: true }).click()
  await page.waitForSelector('text=Bedömning av annonsen'); await page.waitForTimeout(700)
  await page.screenshot({ path: `${out}/${name}-v2-bedomning.png` })
  await page.getByRole('dialog').getByRole('button', { name: 'Lägg på radarn' }).click(); await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}/${name}-v3-radar-full.png`, fullPage: true })
  // Fallback: the function is unreachable → guesses from the link
  await page.unroute('**/api/vinted?url=*'); await page.route('**/api/vinted?url=*', r => r.fulfill({ json: { ok: false, reason: 'Vinted släppte inte in läsningen (403).' } }))
  await page.locator('#vinted-link').fill('https://www.vinted.se/items/123-arket-overshirt-ull-olive')
  await page.getByRole('button', { name: 'Bedöm', exact: true }).click()
  await page.waitForSelector('text=Bedömning av annonsen'); await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}/${name}-v4-fallback.png` })
  await ctx.close()
  if (errors.length) console.log(name, 'ERRORS:', errors)
}
await run('iphone', { ...devices['iPhone 15 Pro'] })
await run('dator', { viewport: { width: 1440, height: 900 } })
await browser.close(); console.log('ok')
