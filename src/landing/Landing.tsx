import { useEffect, useRef, type CSSProperties, type MouseEvent } from 'react'
import { Biscuit } from '../components/Biscuit'
import { HILL, Sun } from '../components/Scene'
import { useArrival } from './arrival'

const NAME = [...'Nudgeling']

/** A hill across the whole width, solid down to the bottom of the window. */
function Hill({ className }: { className: 'far' | 'near' }) {
  return (
    <div className={`hill ${className}`} aria-hidden="true">
      <svg viewBox="0 0 390 72" preserveAspectRatio="none">
        <path d={HILL} fill="currentColor" />
      </svg>
      <div />
    </div>
  )
}

/**
 * One screen: the name grows out of the grass, then Biscuit runs in, nudges it, barks and
 * sits down beside it. It must never import the store: loading it counts as a visit to the app.
 */
export function Landing({ onStart }: { onStart: () => void }) {
  const { stage, barking, bark, sound } = useArrival()
  const go = useRef<HTMLAnchorElement>(null)
  const called = useRef(false)
  // "Call Biscuit" is gone: the keyboard goes on from Start.
  useEffect(() => {
    if (stage === 'here' && called.current && document.activeElement === document.body) go.current?.focus()
  }, [stage])

  function open(e: MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onStart()
  }

  return (
    <main className={`landing is-${stage} ${barking ? 'is-barking' : ''}`}>
      <Sun x={0} y={0} />
      <div className="name">
        <Hill className="far" />
        <Hill className="near" />
        <h1 aria-label="Nudgeling">
          {NAME.map((letter, i) => (
            <span key={i} aria-hidden="true" style={{ '--i': i } as CSSProperties}>
              {letter}
            </span>
          ))}
        </h1>
        <button type="button" className="seat" aria-label="Hear Biscuit bark" onClick={bark}>
          {/* Sitting and running, on the same spot. landing.css shows one at a time. */}
          <span className="runner">
            <Biscuit lively className="as-sit" />
            <Biscuit lively pose="run" className="as-run" />
          </span>
          <span className="woof" aria-hidden="true" onAnimationStart={sound}>
            Woof!
          </span>
        </button>
      </div>
      {stage === 'calling' ? (
        // The click itself is heard in useArrival, like a click anywhere else.
        <button type="button" className="btn btn-primary start" onClick={() => (called.current = true)}>
          Call Biscuit
        </button>
      ) : (
        <a ref={go} className="btn btn-primary start" href={`${import.meta.env.BASE_URL}app/`} onClick={open}>
          Start
        </a>
      )}
    </main>
  )
}
