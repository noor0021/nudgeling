/// <reference types="node" />
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * The page may only talk to its own address, and to Spotify's player when the user opens it.
 * So "it stays on your phone" is a rule the browser enforces, not only a promise.
 */
const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  'frame-src https://open.spotify.com',
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

/** Where the site will live, such as https://nudgeling.app. Only the picture of a shared link needs it. */
const { SITE_URL } = process.env

/** Adds the policy to both pages, and writes sw.js with the list of files to keep for offline use. */
function production(): Plugin {
  let base = '/'
  return {
    name: 'nudgeling-production',
    apply: 'build',
    configResolved(c) {
      base = c.base
    },
    transformIndexHtml: (html) => ({
      // Link previews need the full address of the picture.
      html: SITE_URL ? html.replace(/(property="og:image" content=")[^"]*/, `$1${SITE_URL.replace(/\/$/, '')}/share.png`) : html,
      tags: [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' }],
    }),
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const still = readdirSync('public').filter((f) => !f.startsWith('.'))
        // Only woff2: every browser with a service worker reads it.
        const built = Object.keys(bundle).filter((f) => f.startsWith('assets/') && !f.endsWith('.woff'))
        const pages = ['', 'app/']
        const version = createHash('sha256')
        for (const f of built.sort()) version.update(f)
        for (const f of still) version.update(readFileSync(`public/${f}`))
        for (const f of Object.values(bundle)) if (f.type === 'asset' && f.fileName.endsWith('.html')) version.update(f.source)
        const source = readFileSync('src/sw.js', 'utf8')
          .replace("'__VERSION__'", JSON.stringify(version.digest('hex').slice(0, 12)))
          .replace("['__FILES__']", JSON.stringify([...pages, ...still, ...built].map((f) => base + f)))
        this.emitFile({ type: 'asset', fileName: 'sw.js', source })
      },
    },
  }
}

// Two pages: the landing page at / and the app at /app/
// BASE=/nudgeling/ npm run build makes a copy for a folder, such as GitHub Pages.
export default defineConfig({
  base: process.env.BASE ?? '/',
  plugins: [react(), production()],
  server: { port: 5173 },
  build: { rolldownOptions: { input: ['index.html', 'app/index.html'] } },
})
