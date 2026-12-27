import { useEffect, useRef, useState, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { Landing } from './Landing'
import { Tour } from './Tour'
import { useTour } from './useTour'

const APP_URL = `${import.meta.env.BASE_URL}app/`

/** One screen melts into the next, where the browser can do that. */
function smoothly(change: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
  document.startViewTransition(() => flushSync(change))
}

/** Fetches the app's files without running them: running them would count as a visit. */
async function warmUp() {
  try {
    const page = new DOMParser().parseFromString(await (await fetch(APP_URL)).text(), 'text/html')
    for (const el of page.querySelectorAll('script[type=module][src], link[rel=modulepreload]')) {
      const href = el.getAttribute('src') ?? el.getAttribute('href')!
      document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href }))
    }
  } catch {
    /* offline or slow: Start loads them */
  }
}

/** The landing page, then on the first Start the tour, then the app: all without loading a new page. */
export function Front() {
  const [App, setApp] = useState<ComponentType | null>(null)
  const opened = useRef(false)

  /** The address changes first, because the app reads it. */
  async function openApp(replace: boolean) {
    if (opened.current) return
    opened.current = true
    history[replace ? 'replaceState' : 'pushState'](null, '', APP_URL)
    try {
      const { App } = await import('../ready')
      document.title = 'Nudgeling'
      smoothly(() => setApp(() => App))
    } catch {
      location.reload() // a new version came out meanwhile: open its page the plain way
    }
  }
  const { step, start, ...tour } = useTour(openApp, smoothly)

  useEffect(() => {
    void warmUp()
    // Forward to the app from the landing page. The way back is in App.tsx.
    const onPop = () => {
      if (!opened.current && location.pathname.startsWith(APP_URL)) location.reload()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  if (App) return <App />
  return step === null ? <Landing onStart={start} /> : <Tour step={step} {...tour} />
}
