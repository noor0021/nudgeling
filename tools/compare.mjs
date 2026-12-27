// Compares every screen with its PDF page at 390x844.
// usage: node tools/compare.mjs <dir with p1.png..p13.png at 780x1688> <out dir>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { launch, URL } from './browser.mjs'

const [refs, out] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const PAGES = ['energy', 'today', 'just2', 'bones', 'safe', 'tools', 'down', 'focus', 'dump', 'habits', 'buddy', 'pick', 'welcome']

const browser = await launch()
const text = {}
const lines = []
async function compare([i, name]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  const tool = await ctx.newPage()
  await page.addInitScript(() => sessionStorage.setItem('nudgeling.sample', 'said'))
  await page.goto(URL)
  await page.evaluate((name) => {
    localStorage.clear()
    return name
  }, name)
  await page.reload()
  if (name !== 'energy') {
    await page.getByRole('button', { name: /^Low/ }).click()
    await page.evaluate((name) => {
      const k = 'nudgeling.demo'
      const s = JSON.parse(localStorage.getItem(k))
      s.route = name === 'just2' ? { name, id: 't1' } : { name }
      localStorage.setItem(k, JSON.stringify(s))
    }, name)
    await page.reload()
  }
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(150)
  text[i + 1] = await page.evaluate(() => {
    const c = document.createElement('canvas').getContext('2d')
    const rows = []
    const add = (str, rect, st) => {
      c.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`
      const m = c.measureText('x')
      const inner = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent
      rows.push({ t: str, x: rect.left, base: rect.top + (rect.height - inner) / 2 + m.fontBoundingBoxAscent, size: parseFloat(st.fontSize) })
    }
    const w = document.createTreeWalker(document.querySelector('.app'), NodeFilter.SHOW_TEXT)
    while (w.nextNode()) {
      const n = w.currentNode
      if (!n.data.trim()) continue
      const r = document.createRange()
      r.selectNodeContents(n)
      for (const rect of r.getClientRects()) add(n.data, rect, getComputedStyle(n.parentElement))
    }
    return rows
  })
  const shot = join(out, `mine${i + 1}.png`)
  await page.screenshot({ path: shot })
  const b64 = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64')
  const res = await tool.evaluate(
    async ([a, b]) => {
      const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = src })
      const [A, B] = [await load(a), await load(b)]
      const W = A.width, H = A.height
      const px = (im) => { const c = new OffscreenCanvas(W, H).getContext('2d'); c.drawImage(im, 0, 0); return c.getImageData(0, 0, W, H) }
      const [da, db] = [px(A), px(B)]
      const cv = document.createElement('canvas'); cv.width = W * 3 + 40; cv.height = H
      const g = cv.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0, 0, cv.width, H)
      g.drawImage(A, 0, 0); g.drawImage(B, W + 20, 0)
      const d = g.createImageData(W, H); let bad = 0
      for (let i = 0; i < da.data.length; i += 4) {
        const e = Math.max(...[0, 1, 2].map((k) => Math.abs(da.data[i + k] - db.data[i + k])))
        const hit = e > 40; bad += hit
        d.data.set(hit ? [200, 0, 120, 255] : [255 - e * 2, 255 - e * 2, 255 - e * 2, 255], i)
      }
      g.putImageData(d, W * 2 + 40, 0)
      return { pct: (bad / (W * H)) * 100, img: cv.toDataURL('image/png') }
    },
    [b64(join(refs, `p${i + 1}.png`)), b64(shot)],
  )
  writeFileSync(join(out, `cmp${i + 1}.png`), Buffer.from(res.img.split(',')[1], 'base64'))
  lines[i] = `${String(i + 1).padStart(2)} ${name.padEnd(8)} ${res.pct.toFixed(2)}% of pixels differ`
  await ctx.close()
}
const queue = [...PAGES.entries()]
await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = queue.shift()); ) await compare(job) }))
console.log(lines.join('\n'))
writeFileSync(join(out, 'text.json'), JSON.stringify(text))
await browser.close()
