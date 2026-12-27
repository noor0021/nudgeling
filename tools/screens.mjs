// Makes docs/screens.png, the picture in the README. Needs `npm run dev`.
import { launch, APP, URL } from './browser.mjs'

const browser = await launch()
const day = (patch) => async (p) => {
  await p.goto(URL)
  await p.locator('.level').first().click()
  await p.evaluate((patch) => {
    const s = JSON.parse(localStorage.getItem('nudgeling.demo'))
    localStorage.setItem('nudgeling.demo', JSON.stringify({ ...s, ...patch }))
  }, patch)
  await p.reload()
}
const SCREENS = [
  async (p) => {
    await p.goto(APP)
    await p.getByRole('button', { name: 'Nice to meet you' }).click()
    await p.getByRole('textbox').fill('Write my history essay')
    await p.getByRole('button', { name: 'Make it tiny' }).click()
  },
  day({ route: { name: 'today' } }),
  async (p) => {
    await day({ route: { name: 'just2', id: 't5' }, bones: 7 })(p)
    await p.getByRole('button', { name: 'Start and fetch a bone' }).click()
  },
  day({ route: { name: 'wardrobe' }, bones: 80, wearing: 'cap' }),
  day({ route: { name: 'breathe' } }),
]
const shots = await Promise.all(SCREENS.map(async (go) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' })
  await ctx.addInitScript(() => sessionStorage.setItem('nudgeling.sample', 'said'))
  const p = await ctx.newPage()
  await go(p)
  await p.locator('h1').waitFor()
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(200)
  return (await p.screenshot()).toString('base64')
}))
const sheet = await browser.newPage({ viewport: { width: 1600, height: 400 } })
await sheet.setContent(`<body style="margin:0;padding:28px;background:#F6F4EC;display:grid;grid-template-columns:repeat(5,1fr);gap:20px">${shots.map((s) => `<img src="data:image/png;base64,${s}" style="width:100%;display:block;border-radius:26px">`).join('')}`)
await sheet.screenshot({ path: 'docs/screens.png', fullPage: true })
await browser.close()
