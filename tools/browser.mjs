import { chromium } from 'playwright'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const SITE = process.env.URL ?? 'http://localhost:5173/'
export const APP = `${SITE}app/`
/** The sample day of the design, apart from real data. */
export const URL = `${APP}?demo`

/** Playwright's own browser if installed, else any Chromium already in its cache (or $CHROME). */
export async function launch(args = []) {
  const cache = join(process.env.HOME ?? '', 'Library/Caches/ms-playwright')
  const cached = (existsSync(cache) ? readdirSync(cache) : [])
    .filter((d) => /^chromium-\d+$/.test(d))
    .map((d) => join(cache, d, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'))
    .find(existsSync)
  const executablePath = process.env.CHROME ?? (existsSync(chromium.executablePath()) ? undefined : cached)
  // The full browser, not Playwright's small headless one, which refuses every notification.
  return chromium.launch({ ...(executablePath ? { executablePath } : { channel: 'chromium' }), args })
}
