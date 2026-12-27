import { useEffect, useRef, useState } from 'react'
import { playBark } from '../bark'

/** Times from landing.css, in ms. */
const NAME_GROWS = 1200
const ARRIVES = 2900
const BARK_LASTS = 1100
/** The second half of a double tap on "Call Biscuit" does not skip him. */
const DOUBLE_TAP = 400

/**
 * naming: the name grows. calling: he waits to be called. arriving: he runs in and barks. here: he sits.
 *
 * Browsers keep a page silent until the visitor clicks, unless they already trust the site.
 * Then Biscuit waits for a click, so his bark is always heard, just when "Woof!" shows.
 * Once he runs, a click or key skips to the end.
 */
export type Stage = 'naming' | 'calling' | 'arriving' | 'here'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function useArrival() {
  const [stage, setStage] = useState<Stage>(() => (still() ? 'here' : 'naming'))
  const [barking, setBarking] = useState(false)
  const audio = useRef<AudioContext | null>(null)

  /** Called when "Woof!" starts to show, so the two are always together. */
  function sound() {
    const ctx = audio.current
    if (ctx?.state === 'running') playBark(ctx)
  }

  function bark() {
    if (barking || stage !== 'here') return
    const show = () => {
      setBarking(true)
      if (still()) sound() // nothing moves, so nothing announces the "Woof!"
      setTimeout(() => setBarking(false), BARK_LASTS)
    }
    if (audio.current) void audio.current.resume().then(show, show)
    else show()
  }

  useEffect(() => {
    try {
      audio.current = new AudioContext()
    } catch {
      /* no sound on this device: the "Woof!" still shows */
    }
    return () => {
      void audio.current?.close()
      audio.current = null
    }
  }, [])

  useEffect(() => {
    if (stage === 'here') return
    const from = Date.now()
    const awake = () => !audio.current || audio.current.state === 'running'
    const call = () => {
      void audio.current?.resume()
      if (stage === 'calling') setStage('arriving')
    }
    const onClick = () => {
      if (stage !== 'arriving') call()
      else if (Date.now() - from > DOUBLE_TAP) setStage('here')
    }
    const onKey = (e: KeyboardEvent) => {
      if (stage === 'arriving' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && Date.now() - from > DOUBLE_TAP) setStage('here')
    }
    const timer =
      stage === 'naming' ? setTimeout(() => setStage(awake() ? 'arriving' : 'calling'), NAME_GROWS)
      : stage === 'arriving' ? setTimeout(() => setStage('here'), ARRIVES)
      : undefined
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [stage])

  return { stage, barking, bark, sound }
}
