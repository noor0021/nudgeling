import { useState } from 'react'
import { TWO, endSession, go, hasBoneToday, hasMoreSteps, nextStep, startSession, stepFor } from '../actions'
import { Bone } from '../components/Bone'
import { Header, Page } from '../components/Page'
import { Hill, Prop, Puppy, Stage } from '../components/Scene'
import { GIFTS } from '../day'
import { today, useStore, type Task } from '../store'
import { startTimer, useTimer } from '../timer'

export function JustTwo({ task, tiny }: { task: Task; tiny: boolean }) {
  const s = useStore()
  const timer = useTimer('two', TWO)
  // Only play the fetch when Start is tapped here, not again after a refresh.
  const [fetching, setFetching] = useState(false)

  // Left open over night: the clock may run out, but a new day is a new start with its own bone.
  const started = s.session?.taskId === task.id && (s.session.day === today() || timer.running)
  const step = stepFor(task, started ? s.session!.tiny : tiny)
  const hadBone = hasBoneToday(s, task.id)
  const finished = started && !timer.running
  const more = hasMoreSteps(task)
  // With one step of its own the card reads as in the PDF. Otherwise it says what this is about.
  const n = task.steps.length
  const where = n !== 1 && (
    <p className="step-count">
      <span>{task.title}</span>
      {n > 1 && <span>{`Step ${task.stepAt + 1} of ${n}`}</span>}
    </p>
  )
  // Said once, with the fetch: what this bone brought.
  const gift = fetching && (s.bones === 12 ? { name: 'new kennel' } : GIFTS.find((g) => g.at === s.bones))

  function start() {
    setFetching(!hadBone)
    startSession(task.id, tiny)
  }

  return (
    <Page name="just2" bg="cream">
      <div className="topbar">
        <button type="button" className="link" onClick={() => go({ name: 'today' })}>
          Back
        </button>
        <button type="button" className="link" onClick={() => go({ name: 'taskform', id: task.id })}>
          Edit
        </button>
      </div>
      <Header base={141 - 90} title="Just 2 minutes" />
      <section className="card step" aria-live="polite">
        {!started && (
          <>
            {where}
            <h2 className="step-text">{step}</h2>
            <p className="step-sub">{hadBone ? 'Biscuit saved this bone today.' : 'Starting earns the bone.'}</p>
          </>
        )}
        {started && !finished && (
          <>
            {where}
            <p className="step-small">{step}</p>
            <div className="step-clock" role="timer" aria-live="off">
              {timer.text}
            </div>
            <p className="step-sub">
              {gift ? `You started. Biscuit got a ${gift.name.toLowerCase()}!` : 'You started. That earned the bone.'}
            </p>
          </>
        )}
        {finished && (
          <>
            <h2 className="step-text">That was 2 minutes</h2>
            <p className="step-sub">Whatever you pick next is fine.</p>
          </>
        )}
      </section>
      <Stage
        from={330} to={668} min={222} ground={551.2} cx={205}
        hills={
          <>
            <Hill y={462} />
            <Hill y={528} color="var(--hill-dark)" />
          </>
        }
      >
        {!started && !hadBone && (
          <Prop x={262} y={534}>
            <Bone scale={1.2} rotate={-12} />
          </Prop>
        )}
        <Puppy x={150} y={551.2} scale={1.1} className={fetching ? 'is-fetching' : ''}>
          {started && <Bone scale={0.75} className="mouth-bone" />}
        </Puppy>
      </Stage>
      <div className={`actions ${finished ? '' : 'is-sticky'} ${started && more ? 'is-pair' : ''}`}>
        {!started && (
          <button type="button" className="btn btn-primary r28" onClick={start}>
            {hadBone ? 'Start again' : 'Start and fetch a bone'}
          </button>
        )}
        {started && !finished && !more && (
          <button type="button" className="btn btn-primary r28" onClick={() => endSession(task.id, true)}>
            I’m done
          </button>
        )}
        {(finished || (started && more)) && (
          <>
            <button
              type="button"
              className="btn btn-primary r28"
              onClick={() => (more ? nextStep(task.id) : startTimer('two', TWO))}
            >
              {more ? 'Next tiny step' : 'Keep going'}
            </button>
            <button type="button" className="btn r28" onClick={() => endSession(task.id, true)}>
              I’m done
            </button>
          </>
        )}
      </div>
      <button
        type="button"
        className="link link-centre"
        onClick={() => (started ? endSession(task.id, false) : go({ name: 'today' }))}
      >
        {started ? 'Stop here, that is okay' : 'Not now, that is okay'}
      </button>
    </Page>
  )
}
