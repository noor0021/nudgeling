// usage: node tools/shot.mjs <outfile> [--click "text"]...  (screenshots the phone at 390x844)
import { chromium } from 'playwright'
const [out, ...rest] = process.argv.slice(2)
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing` })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.128205 })
await page.goto('http://localhost:5173/')
await page.waitForTimeout(400)
for (let i = 0; i < rest.length; i += 2) {
  if (rest[i] === '--click') { await page.getByText(rest[i + 1], { exact: true }).first().click(); await page.waitForTimeout(300) }
}
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: out })
await browser.close()
