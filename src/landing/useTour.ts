import { useEffect, useRef, useState } from 'react'

const SEEN = 'nudgeling.toured'

const savedStep = (state: unknown) => (state as { tour?: number } | null)?.tour

/** The step to open with, or null for the landing page. */
const first = () => savedStep(history.state) ?? (new URLSearchParams(location.search).has('tour') ? 0 : null)

function seen(): boolean {
  try {
    return !!localStorage.getItem(SEEN)
  } catch {
    return false
  }
}

/**
 * Where the visitor is in the tour. The first Start on the landing page opens it, and `/?tour`
 * any time. Each step is a page in the browser's history, so Back goes one step back.
 * It ends in the app, which takes the tour's place in the history: Back goes past it.
 */
export function useTour(openApp: (replace: boolean) => void, smoothly: (change: () => void) => void) {
  const [step, setStep] = useState(first)
  const over = useRef(false)

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (!over.current) setStep(savedStep(e.state) ?? first())
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  function show(to: number) {
    history.pushState({ tour: to }, '')
    if (to) setStep(to)
    else smoothly(() => setStep(to))
  }

  function finish() {
    if (over.current) return
    over.current = true
    try {
      localStorage.setItem(SEEN, '1')
    } catch {
      /* storage blocked: it shows again next time, and can be skipped */
    }
    if (!step) return openApp(true)
    window.addEventListener('popstate', () => openApp(true), { once: true })
    history.go(-step)
  }

  return {
    step,
    start: () => (seen() ? openApp(false) : show(0)),
    next: () => show((step ?? 0) + 1),
    finish,
    back: () => history.back(),
  }
}
