import { chromium, devices } from 'playwright'
import { mkdirSync } from 'node:fs'

const url = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? 'screenshots'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch()

async function settle(page) { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(450) }

async function shoot(name, ctxOpts, scale) {
  const ctx = await browser.newContext({ ...ctxOpts, ...(scale ? { deviceScaleFactor: scale } : {}) })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => m.type() === 'error' && errors.push(m.text()))

  // Fresh visitor: empty wardrobe
  await page.goto(url)
  await page.waitForSelector('text=Arkivet är tomt.')
  await settle(page)
  await page.screenshot({ path: `${out}/${name}-0-tom.png` })

  // Demo data
  await page.goto(`${url}/?demo#/`)
  await page.waitForSelector('text=Overshirt ullfilt')
  await settle(page)
  await page.screenshot({ path: `${out}/${name}-1-garderoben.png` })

  await page.goto(`${url}/?demo#/studio`)
  await page.waitForSelector('text=Torsdag på kontoret')
  await settle(page)
  await page.screenshot({ path: `${out}/${name}-5-studion.png` })
  await page.getByRole('button', { name: 'Jobb', exact: true }).click()
  await settle(page)
  await page.screenshot({ path: `${out}/${name}-6-studion-filtrerad.png` })
  await page.getByRole('button', { name: 'Jobb', exact: true }).click()
  await page.getByText('Verkstad på lördag').click()
  await page.getByText('Bar den här idag').click()
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${out}/${name}-7-look.png` })
  await page.getByRole('button', { name: 'Stäng' }).click()
  await page.getByLabel('Ny look').click()
  await page.getByRole('button', { name: /Arbetsjacka/ }).click()
  await page.getByRole('button', { name: /Oxfordskjorta/ }).click()
  await page.getByRole('button', { name: /Chinos/ }).click()
  await page.getByRole('button', { name: /Läderkänga/ }).click()
  await page.getByRole('button', { name: /Stickad mössa/ }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}/${name}-8-ny-look.png` })
  await page.getByRole('button', { name: 'Stäng' }).click()

  await page.goto(`${url}/?demo#/stylist`)
  await page.waitForSelector('text=Dagens förslag')
  await settle(page)
  await page.screenshot({ path: `${out}/${name}-9-stylisten.png` })
  await page.getByRole('button', { name: 'Jobb', exact: true }).click()
  await settle(page)
  await page.screenshot({ path: `${out}/${name}-10-stylisten-jobb.png` })
  await page.getByText('Garderobsanalys').scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: /Arbetsjacka/ }).first().click()
  await settle(page)
  await page.getByText('Tre sätt att bära').scrollIntoViewIfNeeded()
  await page.screenshot({ path: `${out}/${name}-11-styla-plagg.png` })
  await page.getByText('Garderobsanalys').scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, -40))
  await settle(page)
  await page.screenshot({ path: `${out}/${name}-12-analys.png` })
  await ctx.close()
  if (errors.length) console.log(name, 'ERRORS:', errors)
}

// Legacy check: a v1 visitor who was auto-seeded gets the examples removed
async function legacyCheck() {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto(`${url}/?demo#/`)
  await page.waitForSelector('text=Overshirt ullfilt')
  await page.evaluate(() => new Promise((res, rej) => {
    const r = indexedDB.open('garderoben')
    r.onsuccess = () => { const tx = r.result.transaction('meta', 'readwrite'); tx.objectStore('meta').put({ key: 'seeded', value: '1' }); tx.oncomplete = res; tx.onerror = rej }
  }))
  await page.goto(`${url}/#/`)
  await page.waitForSelector('text=Arkivet är tomt.', { timeout: 5000 })
  console.log('legacy examples removed: OK')
  await ctx.close()
}

await legacyCheck()
await shoot('iphone', devices['iPhone 15 Pro'])
await shoot('dator', { viewport: { width: 1440, height: 900 } }, 2)
await browser.close()
console.log('ok')
