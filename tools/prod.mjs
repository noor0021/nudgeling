// Checks the built site, which the other tests do not see: offline use, the security policy, the icons.
// usage: npm run build && npm run test:prod
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { launch } from './browser.mjs'

const server = await preview({ preview: { port: 4199, strictPort: true }, logLevel: 'silent' })
const SITE = 'http://localhost:4199/'
const browser = await launch()

async function open() {
  const complaints = []
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['notifications'] })
  const p = await ctx.newPage()
  p.setDefaultTimeout(8000)
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/AudioContext was not allowed|ERR_INTERNET_DISCONNECTED/.test(m.text()) && complaints.push(m.text()))
  p.on('pageerror', (e) => complaints.push(e.message))
  return { ctx, p, complaints }
}
const ready = (p) => p.evaluate(async () => void (await navigator.serviceWorker.ready))

const tests = {
  async 'works without internet, both pages, with fonts'() {
    const { ctx, p, complaints } = await open()
    await p.goto(SITE)
    await ready(p)
    await ctx.setOffline(true)
    await p.reload()
    await p.getByRole('button', { name: 'Call Biscuit' }).click()
    await p.locator('.landing.is-here').waitFor()
    await p.locator('.start').click()
    await p.getByRole('heading', { name: 'When starting is hard' }).waitFor()
    await p.getByRole('button', { name: 'Skip' }).click()
    await p.getByRole('heading', { name: 'Hi, I’m Biscuit' }).waitFor()
    await p.goBack()
    await p.getByRole('heading', { name: 'Nudgeling' }).waitFor()
    for (const url of [`${SITE}app/`, `${SITE}app/?demo`]) {
      await p.goto(url)
      await p.locator('h1').waitFor()
    }
    assert.equal(await p.evaluate(async () => (await document.fonts.load('600 30px Fraunces')).length > 0 && document.fonts.check('600 30px Fraunces')), true)
    await p.locator('.level').first().click()
    await p.getByRole('heading', { name: 'Three bones today' }).waitFor()
    assert.deepEqual(complaints, [])
    await ctx.close()
  },
  async 'every screen obeys the security policy'() {
    const { ctx, p, complaints } = await open()
    const outside = []
    p.on('request', (r) => !r.url().startsWith(SITE) && !/^(blob|data):/.test(r.url()) && outside.push(r.url()))
    await p.goto(`${SITE}?tour`)
    for (let i = 0; i < 7; i++) await p.locator('.tour-go button').click()
    await p.getByRole('heading', { name: 'Hi, I’m Biscuit' }).waitFor()
    await p.goto(`${SITE}app/?demo`)
    await p.locator('.level').first().click()
    for (const name of ['today', 'just2', 'taskform', 'bones', 'safe', 'tools', 'down', 'focus', 'dump', 'habits', 'buddy', 'pick', 'welcome', 'wardrobe', 'lookback', 'breathe', 'settings']) {
      await p.evaluate((name) => {
        const s = JSON.parse(localStorage.getItem('nudgeling.demo'))
        localStorage.setItem('nudgeling.demo', JSON.stringify({ ...s, wearing: 'cap', route: { name, id: 't1' } }))
      }, name)
      await p.reload()
      await p.locator('h1').waitFor()
    }
    assert.deepEqual(outside, [])
    assert.deepEqual(complaints, [])
    // And it does stop a page that tries to send something out.
    const sent = await p.evaluate(() => fetch('https://example.com/?note=secret').then(() => 'sent', () => 'stopped'))
    assert.equal(sent, 'stopped')
    await ctx.close()
  },
  async 'can be installed: manifest, icons, notifications through the worker'() {
    const { ctx, p } = await open()
    await p.goto(`${SITE}app/`)
    await ready(p)
    const cdp = await ctx.newCDPSession(p)
    const { errors } = await cdp.send('Page.getAppManifest')
    assert.deepEqual(errors, [])
    const sizes = await p.evaluate(async () => {
      const m = await (await fetch('/manifest.webmanifest')).json()
      return Promise.all(m.icons.map(async (i) => {
        const bmp = await createImageBitmap(await (await fetch(`/${i.src}`)).blob())
        return [`${bmp.width}x${bmp.height}`, i.sizes]
      }))
    })
    for (const [real, said] of sizes) assert.equal(real, said)
    const shown = await p.evaluate(async () => {
      const sw = await navigator.serviceWorker.getRegistration()
      await sw.showNotification('Focus time is done', { tag: 't' })
      return (await sw.getNotifications()).length
    })
    assert.equal(shown, 1)
    await ctx.close()
  },
  async 'an older saved copy is cleared when a new version arrives'() {
    const { ctx, p } = await open()
    await p.goto(SITE)
    await p.evaluate(() => caches.open('nudgeling-old'))
    await ready(p)
    const again = await p.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration()).unregister()
      const r = await navigator.serviceWorker.register('/sw.js?again')
      const w = r.installing ?? r.waiting ?? r.active
      if (w.state !== 'activated') await new Promise((ok) => w.addEventListener('statechange', () => w.state === 'activated' && ok()))
      return caches.keys()
    })
    assert.ok(again.length === 1 && !again.includes('nudgeling-old'), again.join())
    await ctx.close()
  },
}

let failed = 0
await Promise.all(
  Object.entries(tests).map(async ([name, run]) => {
    try {
      await run()
      console.log(`ok    ${name}`)
    } catch (e) {
      failed++
      console.log(`FAIL  ${name}\n      ${String(e.message).split('\n').slice(0, 12).join('\n      ')}`)
    }
  }),
)
await browser.close()
await server.close()
console.log(`\n${Object.keys(tests).length - failed}/${Object.keys(tests).length} passed`)
process.exit(failed ? 1 : 0)
