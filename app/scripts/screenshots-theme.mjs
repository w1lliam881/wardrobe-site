// Every page in both themes, phone and desktop.
import { chromium, devices } from 'playwright'
import { mkdirSync } from 'node:fs'
const url = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? 'screenshots'
const only = process.argv[4]
mkdirSync(out, { recursive: true })
const PAGES = { garderob: '#/', studio: '#/studio', dagbok: '#/dagbok', stylisten: '#/stylist', radar: '#/radar', board: '#/board', insikter: '#/insikter' }
const browser = await chromium.launch()
for (const theme of ['dark', 'light']) {
  for (const [dev, opts] of [['iphone', devices['iPhone 15 Pro']], ['dator', { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await browser.newContext(opts)
    await ctx.addInitScript(t => localStorage.setItem('theme', t), theme)
    const page = await ctx.newPage()
    page.on('pageerror', e => console.log('ERR', e.message))
    await page.goto(`${url}/?demo#/`); await page.waitForTimeout(800)
    for (const [name, hash] of Object.entries(PAGES)) {
      if (only && !only.split(',').includes(name)) continue
      await page.evaluate(h => { location.hash = h }, hash); await page.waitForTimeout(700)
      await page.screenshot({ path: `${out}/${theme}-${dev}-${name}.png`, fullPage: dev === 'dator' ? false : false })
    }
    await ctx.close()
  }
}
await browser.close(); console.log('ok')
