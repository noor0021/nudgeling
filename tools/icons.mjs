// Draws the app icons and the share picture from Biscuit's own shapes. Run again only if he changes.
// usage: node tools/icons.mjs
import { readFileSync } from 'node:fs'
import { launch } from './browser.mjs'

const head = readFileSync('public/favicon.svg', 'utf8').replace(/<svg[^>]*>|<\/svg>/g, '')
const font = (f) => readFileSync(`node_modules/@fontsource/${f}`).toString('base64')
const hills = (y) => `<path d="M0 ${y}C90 ${y - 52} 170 ${y - 32} 240 ${y - 8}C310 ${y + 16} 350 ${y - 12} 390 ${y - 34}V900H0Z" fill="#DCEBD9"/>`

const browser = await launch()
const page = await browser.newPage()
const draw = async (file, w, h, html) => {
  await page.setViewportSize({ width: w, height: h })
  await page.setContent(`<style>body{margin:0;background:#EAF4F8}svg{display:block}</style>${html}`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `public/${file}` })
}
/** `room` is the empty space around his head: a maskable icon can lose its corners. */
const icon = (size, room) => {
  const w = 100 + room * 2
  return `<svg width="${size}" height="${size}" viewBox="${195 - w / 2} ${375 - w / 2} ${w} ${w}">
    <g transform="translate(0 0)"><path d="M0 ${375 + w * 0.2}C90 ${375 + w * 0.1} 170 ${375 + w * 0.14} 240 ${375 + w * 0.2}C310 ${375 + w * 0.26} 350 420 390 400V900H0Z" fill="#C9DFC8"/></g>${head}</svg>`
}
await draw('icon-192.png', 192, 192, icon(192, 14))
await draw('icon-512.png', 512, 512, icon(512, 14))
await draw('icon-maskable-512.png', 512, 512, icon(512, 34))
await draw('apple-touch-icon.png', 180, 180, icon(180, 18))
await draw(
  'share.png', 1200, 630,
  `<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${font('fraunces/files/fraunces-latin-600-normal.woff2')})}
   @font-face{font-family:N;src:url(data:font/woff2;base64,${font('nunito-sans/files/nunito-sans-latin-500-normal.woff2')})}
   h1{position:absolute;left:90px;top:170px;margin:0;font:600 112px/1 F;color:#3D405B}
   p{position:absolute;left:96px;top:310px;margin:0;font:500 34px/1.4 N;color:#3D405B}
   svg{position:absolute}</style>
   <svg width="1200" height="630" viewBox="0 0 390 205" preserveAspectRatio="none">${hills(150)}</svg>
   <svg style="left:790px;top:150px" width="330" height="238" viewBox="145 338 100 72">${head}</svg>
   <h1>Nudgeling</h1><p>A gentle day planner with a puppy,<br>for when starting is the hard part.</p>`,
)
await browser.close()
