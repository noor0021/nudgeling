import { useEffect, useRef, useState, type MouseEvent as Click } from 'react'
import { playBark } from './bark'

/** Times from landing.css, in ms. */
const BARK_AT = 2400
const ALL_DONE = 3900
const BARK_LASTS = 1100
/** How long the two barks can be heard. */
const BARK_HEARD = 700

/**
 * Runs the arrival once, on opening the page. A click or key skips to the end.
 *
 * Browsers keep a page silent until the visitor clicks or presses a key, unless they already
 * trust the site. So Biscuit tries to bark aloud on arrival, and if that was silent, barks at
 * the first click or key. If that is Start, the app opens just after the bark.
 * Tapping Biscuit always barks.
 */
export function useArrival() {
  const [stage, setStage] = useState<'waiting' | 'arriving' | 'here'>('waiting')
  const [barking, setBarking] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const busy = useRef(false)
  const heard = useRef(false)

  function bark() {
    if (busy.current) return
    busy.current = true
    heard.current = true
    setStage('here')
    setBarking(true)
    setTimeout(() => {
      busy.current = false
      setBarking(false)
    }, BARK_LASTS)
    try {
      const ctx = (audio.current ??= new AudioContext())
      const asked = Date.now()
      // A late answer means the browser said no for now: do not bark out of nowhere.
      void ctx.resume().then(() => Date.now() - asked < 500 && playBark(ctx))
    } catch {
      /* no sound on this device: the "Woof!" still shows */
    }
  }

  /** For Start: leaving the page cuts the sound, so let Biscuit finish barking first. */
  function leave(e: Click<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (heard.current && !busy.current) return
    e.preventDefault()
    const { href } = e.currentTarget
    bark()
    setTimeout(() => location.assign(href), BARK_HEARD)
  }

  useEffect(() => {
    let begun = false
    const timers: number[] = []
    const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms))

    const begin = () => {
      if (begun) return
      begun = true
      setStage('arriving')
      later(BARK_AT, () => {
        if (audio.current?.state !== 'running') return
        heard.current = true
        playBark(audio.current)
      })
      later(ALL_DONE, () => setStage('here'))
    }
    const skip = () => {
      begun = true
      timers.forEach(clearTimeout)
      setStage('here')
    }
    const firstTouch = (e: MouseEvent | KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      stop()
      skip()
      if (!heard.current) bark()
    }
    const stop = () => {
      document.removeEventListener('click', firstTouch)
      document.removeEventListener('keydown', firstTouch)
    }

    try {
      audio.current = new AudioContext()
    } catch {
      /* no sound on this device */
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) skip()
    else {
      // Wait for the font, so the letters do not change shape while they grow. But not for long.
      later(1200, begin)
      void document.fonts.load('600 100px Fraunces').then(begin, begin)
    }
    document.addEventListener('click', firstTouch)
    document.addEventListener('keydown', firstTouch)
    return () => {
      begun = true
      timers.forEach(clearTimeout)
      stop()
      void audio.current?.close()
      audio.current = null
    }
  }, [])

  return { stage, barking, bark, leave }
}
