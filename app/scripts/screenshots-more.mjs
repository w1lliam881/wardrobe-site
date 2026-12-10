import { chromium, devices } from 'playwright'
import { mkdirSync } from 'node:fs'
const url = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? 'screenshots'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
async function settle(page) { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500) }
async function run(name, opts) {
  const ctx = await browser.newContext(opts)
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => m.type() === 'error' && errors.push(m.text()))
  await page.goto(`${url}/?demo#/dagbok`)
  await page.waitForSelector('text=Vad har du')
  await settle(page)
  await page.screenshot({ path: `${out}/${name}-d1-dagbok.png` })
  await page.screenshot({ path: `${out}/${name}-d2-dagbok-full.png`, fullPage: true })
  await page.getByRole('button', { name: 'Logga dagens outfit' }).first().click()
  const dlg = page.getByRole('dialog')
  await dlg.getByRole('button', { name: 'Hamnverket Marinblå lammull' }).click()
  await dlg.getByRole('button', { name: 'Indigo & Co Straight 32/32' }).click()
  await dlg.getByRole('button', { name: 'Kilometer Läderkänga' }).click()
  await dlg.getByRole('button', { name: 'Klockren', exact: true }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}/${name}-d3-logga.png` })
  await dlg.getByRole('button', { name: 'Spara dagen' }).click()
  await settle(page)
  await page.screenshot({ path: `${out}/${name}-d4-loggad.png` })
  await page.goto(`${url}/?demo#/radar`); await page.waitForSelector('text=Ullrock'); await settle(page)
  await page.screenshot({ path: `${out}/${name}-r1-radar.png` })
  await page.screenshot({ path: `${out}/${name}-r2-radar-full.png`, fullPage: true })
  await page.goto(`${url}/?demo#/board`); await page.waitForSelector('text=Hamn i november'); await settle(page)
  await page.screenshot({ path: `${out}/${name}-b1-board.png`, fullPage: true })
  await page.goto(`${url}/?demo#/insikter`); await page.waitForSelector('text=Kostnad per användning'); await settle(page)
  await page.screenshot({ path: `${out}/${name}-i1-insikter.png`, fullPage: true })
  await page.goto(`${url}/?demo#/stylist`); await page.waitForSelector('text=Dagens förslag'); await settle(page)
  await page.screenshot({ path: `${out}/${name}-s1-stylisten.png` })
  if (name === 'iphone') {
    await page.getByRole('button', { name: /Mer/ }).click(); await page.waitForTimeout(500)
    await page.screenshot({ path: `${out}/${name}-m1-mer.png` })
  }
  await ctx.close()
  if (errors.length) console.log(name, 'ERRORS:', errors)
}
await run('iphone', { ...devices['iPhone 15 Pro'] })
await run('dator', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
await browser.close()
console.log('ok')
