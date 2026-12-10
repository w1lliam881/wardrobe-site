import { chromium, devices } from 'playwright'
import { mkdirSync } from 'node:fs'

const url = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? 'screenshots'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch()

async function shoot(name, ctxOpts, scale) {
  const ctx = await browser.newContext({ ...ctxOpts, ...(scale ? { deviceScaleFactor: scale } : {}) })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => m.type() === 'error' && errors.push(m.text()))
  await page.goto(url)
  await page.waitForSelector('text=Overshirt ullfilt')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${out}/${name}-1-garderoben.png` })
  await page.screenshot({ path: `${out}/${name}-1b-hela.png`, fullPage: true })
  await page.getByRole('button', { name: 'Jackor', exact: true }).click()
  await page.getByPlaceholder('märke, modell, tagg…').fill('denim')
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${out}/${name}-2-filtrerat.png` })
  await page.getByText('Rensa allt').click()
  await page.getByText('Arbetsjacka i canvas').click()
  await page.getByText('Bar idag').click()
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${out}/${name}-3-detalj.png` })
  await page.getByRole('button', { name: 'Stäng' }).click()
  await page.getByLabel('Lägg till plagg').click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}/${name}-4-nytt-plagg.png` })
  await ctx.close()
  if (errors.length) console.log(name, 'ERRORS:', errors)
}

await shoot('iphone', devices['iPhone 15 Pro'])
await shoot('dator', { viewport: { width: 1440, height: 900 } }, 2)
await browser.close()
console.log('ok')
