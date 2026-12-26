import { useState, type CSSProperties, type ReactNode } from 'react'
import { Biscuit } from '../components/Biscuit'
import { Bone } from '../components/Bone'
import { Kennel } from '../components/Kennel'
import { HILL, Sun } from '../components/Scene'
import { COPY, LEVELS, LIMIT, SAMPLE_TASKS } from '../day'
import type { Energy } from '../store'
import { useArrival } from './arrival'

/*
 * The landing page is one landscape: each section is the next hill, in the PDF's colors.
 * It must never import the store: loading it counts as a visit to the app.
 */

/** The top edge of a section: a hill in the section's own color. */
function Edge({ flip = false }: { flip?: boolean }) {
  return (
    <svg className={flip ? 'edge flip' : 'edge'} viewBox="0 0 390 72" preserveAspectRatio="none" aria-hidden="true">
      <path d={HILL} fill="currentColor" />
    </svg>
  )
}

/** A hill inside a scene, solid down to the bottom of the scene. */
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

/** Biscuit sitting and running, on the same spot. landing.css shows one at a time. */
function Runner({ children }: { children?: ReactNode }) {
  return (
    <span className="runner">
      <Biscuit lively className="as-sit" />
      <Biscuit lively pose="run" className="as-run" />
      {children}
    </span>
  )
}

function OpenApp() {
  return (
    <a className="btn btn-primary" href="/app/">
      Open Nudgeling
    </a>
  )
}

const NAME = [...'Nudgeling']

/** The name grows out of the grass, then Biscuit runs in, nudges it, barks and sits down beside it. */
function Hero() {
  const { stage, barking, bark } = useArrival()
  return (
    <header className={`hero is-${stage} ${barking ? 'is-barking' : ''}`}>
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
          <Runner />
          <span className="woof" aria-hidden="true">
            Woof!
          </span>
        </button>
      </div>
      <div className="hero-words">
        <p className="tagline">You only have to start.</p>
        <p className="lead">
          A gentle day planner for students who get stuck before the first step. Start one tiny thing, and Biscuit fetches
          you a bone.
        </p>
        <OpenApp />
      </div>
    </header>
  )
}

function EnergyDemo() {
  const [level, setLevel] = useState<Energy>('low')
  const resting = SAMPLE_TASKS.length - LIMIT[level]
  return (
    <section className="energy" aria-labelledby="energy-title">
      <div className="words">
        <h2 id="energy-title">Your energy decides how long the list is</h2>
        <p>Biscuit asks once a day and is happy with any answer. Try one.</p>
      </div>
      <div className="day">
        <div className="levels" role="group" aria-label="How’s your energy today?">
          {LEVELS.map((l) => (
            <button
              key={l.level}
              type="button"
              className="level"
              aria-pressed={l.level === level}
              style={{ background: `var(--tile-${l.tile})` }}
              onClick={() => setLevel(l.level)}
            >
              {l.name}
            </button>
          ))}
        </div>
        <div className="day-title" aria-live="polite">
          <h3>{COPY[level].title}</h3>
          <p>
            {resting > 0 && `${resting} tasks are resting. `}
            Nothing is overdue.
          </p>
        </div>
        <ul className="day-tasks">
          {SAMPLE_TASKS.map((t, i) => {
            const on = i < LIMIT[level]
            return (
              <li key={t.id} className={on ? 'day-task' : 'day-task is-resting'}>
                <span>
                  <b>{t.title}</b>
                  <small>{on ? t.note : 'Resting'}</small>
                </span>
                <Bone scale={0.6} />
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

const isFetching = () => document.getAnimations().some((a) => a instanceof CSSAnimation && a.animationName === 'fetch')

function Tiny() {
  const [fetched, setFetched] = useState(0)
  const start = () => !isFetching() && setFetched((n) => n + 1)
  return (
    <section className="tiny" aria-labelledby="tiny-title">
      <Edge />
      <ol className="shrink">
        <li>Read 2 pages</li>
        <li>Open your book to chapter 4</li>
        <li>
          Just open your book
          <span className="shrink-clock">2:00</span>
        </li>
      </ol>
      <div className="words">
        <h2 id="tiny-title">Too big? Make it tiny.</h2>
        <p>
          One button turns a task into a first step you can do in 2 minutes. The bone is yours when you start, not when you
          finish. Stopping there is okay.
        </p>
        <button type="button" className="btn btn-primary" onClick={start}>
          {fetched ? 'Fetch another bone' : 'Start and fetch a bone'}
        </button>
        <p className="tiny-line" aria-live="polite">
          {fetched ? 'You started. That earned the bone.' : 'Starting earns the bone.'}
        </p>
      </div>
      <div className="field">
        <Hill className="far" />
        <Hill className="near" />
        <div key={fetched} className={fetched ? 'chase is-fetched' : 'chase'}>
          <div className="dog">
            <Runner>
              <Bone className="dog-bone" />
            </Runner>
          </div>
          <Bone className="grass-bone" />
        </div>
      </div>
    </section>
  )
}

const HELP: { feeling: string; tool: string; what: string; tile: string }[] = [
  { feeling: 'I can’t choose', tool: 'Pick for me', what: 'Biscuit picks one task from today.', tile: 'yellow' },
  { feeling: 'My head is full', tool: 'Brain dump', what: 'Park the thought and get back to now.', tile: 'blue' },
  { feeling: 'I can’t study alone', tool: 'Body double', what: 'You work, Biscuit works beside you.', tile: 'green' },
  { feeling: 'I drift off', tool: 'Focus timer', what: '25 minutes, then a 5-minute rest.', tile: 'pink' },
  { feeling: 'I feel down', tool: 'Music', what: 'Calm, upbeat or quiet. Biscuit jams too.', tile: 'lavender' },
  { feeling: 'I need to say it somewhere', tool: 'Safe Corner', what: 'A note that stays on your device.', tile: 'paper' },
]

function Help() {
  return (
    <section className="help" aria-labelledby="help-title">
      <Edge flip />
      <div className="words">
        <h2 id="help-title">Some days, starting is still hard</h2>
        <p>The Toolbox has something small for that too.</p>
      </div>
      <ul className="feelings">
        {HELP.map((h) => (
          <li key={h.tool}>
            <p className="feeling">{h.feeling}</p>
            <div className="helper" style={{ background: `var(--tile-${h.tile})` }}>
              <h3>{h.tool}</h3>
              <p>{h.what}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Return() {
  return (
    <section className="return" aria-labelledby="return-title">
      <Edge />
      <div className="desk">
        <Biscuit pose="laptop" />
      </div>
      <div className="words">
        <h2 id="return-title">Gone for five days? Good to see you.</h2>
        <p>
          There is no streak to break and no overdue pile. Your bones never reset, and 12 of them get Biscuit a new kennel.
        </p>
        <OpenApp />
      </div>
      <div className="home">
        <Hill className="near" />
        <div className="home-cast">
          <Biscuit />
          <Kennel isNew={false} />
        </div>
      </div>
      <footer>
        <p>Nudgeling is a prototype. There is no account, and what you write stays in this browser.</p>
      </footer>
    </section>
  )
}

export function Landing() {
  return (
    <>
      <Hero />
      <main>
        <EnergyDemo />
        <Tiny />
        <Help />
        <Return />
      </main>
    </>
  )
}
