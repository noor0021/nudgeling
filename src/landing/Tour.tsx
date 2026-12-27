import { useEffect, useState, type ReactNode } from 'react'
import { Bone } from '../components/Bone'
import { Header, Page } from '../components/Page'
import { radioKeys, radioProps } from '../components/radio'
import { Hill, Prop, Puppy, Stage } from '../components/Scene'
import { useFocus } from '../components/useFocus'
import { useSettle } from '../components/useSettle'
import { LEVELS, LIMIT } from '../day'
import type { Energy as Level } from '../store'
import { suggestSteps } from '../steps'
import './tour.css'

type Walk = { next: () => void; finish: () => void; back: () => void }

/** The example, cut up by the same list the app uses. */
const TASK = 'Write my history essay'
const PIECES = suggestSteps(TASK)

const PLACES = [
  { name: 'Today', hint: 'Your short list, made to fit your energy', tile: 'green' },
  { name: 'Tools', hint: 'Focus timer, music, habits, brain dump', tile: 'yellow' },
  { name: 'Bones', hint: 'Every start, and outfits for Biscuit', tile: 'pink' },
  { name: 'Safe', hint: 'A quiet corner for hard moments', tile: 'lavender' },
]

/** One step: the words, something to try, Biscuit, and one button that is always in the same place. */
function Step({
  at, walk, bg, title, sub, full, puppy = 0.8, extra, mouth, fetching, button, onPress, children,
}: {
  at: number; walk: Walk; bg: string; title: string; sub: string
  /** a tall step: Biscuit makes room on short phones */
  full?: boolean
  puppy?: number; extra?: ReactNode; mouth?: ReactNode; fetching?: boolean
  button: string; onPress: () => void; children?: ReactNode
}) {
  return (
    <Page name="tour" bg={bg} className={full ? 'is-full' : ''}>
      <div className="topbar tour-top">
        {at > 0 ? (
          <button type="button" className="link" onClick={walk.back}>
            Back
          </button>
        ) : (
          <span />
        )}
        <div className="dots" role="img" aria-label={`Step ${at + 1} of ${STEPS.length}`}>
          {STEPS.map((_, i) => (
            <span key={i} className={i === at ? 'is-here' : ''} />
          ))}
        </div>
        <button type="button" className="link" onClick={walk.finish}>
          Skip
        </button>
      </div>
      <Header base={51} title={title} sub={sub} />
      {children}
      <Stage
        from={330} to={668} min={puppy > 1 ? 222 : 160} ground={551.2} cx={extra ? 205 : 195} boost={1.1 / puppy}
        hills={<><Hill y={462} /><Hill y={528} color="var(--hill-dark)" /></>}
      >
        {extra}
        <Puppy x={extra || mouth ? 150 : 195} y={551.2} scale={puppy} className={fetching ? 'is-fetching' : ''}>
          {mouth}
        </Puppy>
      </Stage>
      <div className="actions is-sticky tour-go">
        {/* A new button for each label, so a double tap never presses the next one. See useSettle. */}
        <button key={button} type="button" className="btn btn-primary r28" onClick={onPress}>
          {button}
        </button>
      </div>
    </Page>
  )
}

function Hard({ walk, at }: { walk: Walk; at: number }) {
  return (
    <Step
      at={at} walk={walk} bg="sky" puppy={1.2} button="Show me" onPress={walk.next}
      title="When starting is hard" sub="Nudgeling makes it tiny. Here’s how."
    />
  )
}

function Energy({ walk, at }: { walk: Walk; at: number }) {
  const [level, setLevel] = useState<Level>('low')
  const n = LIMIT[level]
  return (
    <Step
      at={at} walk={walk} bg="sky" full button="Next" onPress={walk.next}
      title="Start with your energy" sub="Your list shrinks to fit. Try one."
    >
      <div className="levels" role="radiogroup" aria-label="Energy" onKeyDown={radioKeys}>
        {LEVELS.map((l) => (
          <button
            key={l.level}
            type="button"
            className="level"
            {...radioProps(l.level === level)}
            style={{ background: `var(--tile-${l.tile})` }}
            onClick={() => setLevel(l.level)}
          >
            <span className="level-name">{l.name}</span>
            <span className="small">{l.hint}</span>
          </button>
        ))}
      </div>
      <div className="fits">
        <div className="fits-row" aria-hidden="true">
          {Array.from({ length: LIMIT.high }, (_, i) => (
            <Bone key={i} scale={0.5} variant={i < n ? 'earned' : 'empty'} />
          ))}
        </div>
        <p aria-live="polite">{level === 'high' ? `Up to ${n} tasks today.` : `Only ${n} tasks today. The rest can rest.`}</p>
      </div>
    </Step>
  )
}

function Tiny({ walk, at }: { walk: Walk; at: number }) {
  const [cut, setCut] = useState(false)
  return (
    <Step
      at={at} walk={walk} bg="meadow" full={cut} button={cut ? 'Next' : 'Make it tiny'} onPress={cut ? walk.next : () => setCut(true)}
      title="Too big? Make it tiny" sub={cut ? 'Only the first one matters.' : 'Biscuit cuts it into small steps.'}
    >
      <section className="card tiny-card" aria-live="polite">
        <h2>{TASK}</h2>
        {cut ? (
          <ol className="tiny-steps">
            {PIECES.map((s, i) => (
              <li key={s} className={i ? '' : 'is-first'}>
                {s}
              </li>
            ))}
          </ol>
        ) : (
          <p className="tour-hm">Where do you even begin?</p>
        )}
      </section>
    </Step>
  )
}

function Start({ walk, at }: { walk: Walk; at: number }) {
  const [started, setStarted] = useState(false)
  const [left, setLeft] = useState(120)
  useEffect(() => {
    if (!started) return
    const i = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000)
    return () => clearInterval(i)
  }, [started])
  return (
    <Step
      at={at} walk={walk} bg="cream" puppy={1.1} title="Just 2 minutes" sub="Then stop or go on. Both are fine."
      button={started ? 'Next' : 'Start and fetch a bone'} onPress={started ? walk.next : () => setStarted(true)}
      fetching={started}
      extra={!started && (
        <Prop x={262} y={534}>
          <Bone scale={1.2} rotate={-12} />
        </Prop>
      )}
      mouth={started && <Bone scale={0.75} className="mouth-bone" />}
    >
      <section className="card step" aria-live="polite">
        {started ? (
          <>
            <p className="step-small">{PIECES[0]}</p>
            <div className="step-clock" role="timer" aria-live="off">
              {`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
            </div>
            <p className="step-sub">You started. That earned the bone.</p>
          </>
        ) : (
          <>
            <h2 className="step-text">{PIECES[0]}</h2>
            <p className="step-sub">Starting earns the bone.</p>
          </>
        )}
      </section>
    </Step>
  )
}

function Places({ walk, at }: { walk: Walk; at: number }) {
  return (
    <Step
      at={at} walk={walk} bg="linen" full button="Let’s go" onPress={walk.finish}
      title="That’s really it" sub="Miss a day, or five? Nothing breaks."
    >
      <ul className="places">
        {PLACES.map((p) => (
          <li key={p.name} style={{ background: `var(--tile-${p.tile})` }}>
            <span className="level-name">{p.name}</span>
            <span className="small">{p.hint}</span>
          </li>
        ))}
      </ul>
    </Step>
  )
}

const STEPS = [Hard, Energy, Tiny, Start, Places]

/**
 * How Nudgeling works, by trying it: five short steps with the app's own cards and buttons.
 * Nothing here is saved, and like the landing page it must never import the store.
 */
export function Tour({ step, ...walk }: Walk & { step: number }) {
  const at = Math.min(step, STEPS.length - 1)
  const Now = STEPS[at]
  useFocus(String(at))
  useSettle()
  return (
    <div className="app">
      <div key={at} className="screen">
        <Now walk={walk} at={at} />
      </div>
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="44" height="32" />
        Nudgeling
      </div>
    </div>
  )
}
