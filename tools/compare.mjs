// usage: node tools/compare.mjs <pdfPagePng> <myShotPng> <out.png>  -> side-by-side (PDF left, mine right)
import { chromium } from 'playwright'
import { resolve, dirname, join } from 'node:path'
import { writeFileSync } from 'node:fs'
const [a, b, out] = process.argv.slice(2)
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing` })
const page = await browser.newPage({ viewport: { width: 900, height: 860 } })
const html = join(dirname(resolve(out)), '_compare.html')
writeFileSync(html, `<body style="margin:0;background:#888;display:flex;gap:12px;padding:8px;font:12px sans-serif;color:#fff">
<div>PDF<br><img src="file://${resolve(a)}" style="height:844px;display:block"></div>
<div>Mine<br><img src="file://${resolve(b)}" style="height:844px;display:block"></div></body>`)
await page.goto('file://' + html)
await page.waitForTimeout(300)
await page.screenshot({ path: out, fullPage: true })
await browser.close()
