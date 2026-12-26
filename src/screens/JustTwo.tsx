import { useState } from 'react'
import { TWO, endSession, go, hasBoneToday, startSession, stepFor } from '../actions'
import { Bone } from '../components/Bone'
import { Header, Page } from '../components/Page'
import { Hill, Prop, Puppy, Stage } from '../components/Scene'
import { useStore, type Task } from '../store'
import { startTimer, useTimer } from '../timer'

export function JustTwo({ task, tiny }: { task: Task; tiny: boolean }) {
  const s = useStore()
  const timer = useTimer('two', TWO)
  // Only play the fetch when Start is tapped here, not again after a refresh.
  const [fetching, setFetching] = useState(false)

  const started = s.session?.taskId === task.id
  const step = stepFor(task, started ? s.session!.tiny : tiny)
  const hadBone = hasBoneToday(s, task.id)
  const finished = started && !timer.running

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
            <h2 className="step-text">{step}</h2>
            <p className="step-sub">{hadBone ? 'Biscuit saved this bone today.' : 'Starting earns the bone.'}</p>
          </>
        )}
        {started && !finished && (
          <>
            <p className="step-small">{step}</p>
            <div className="step-clock" role="timer" aria-live="off">
              {timer.text}
            </div>
            <p className="step-sub">You started. That earned the bone.</p>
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
      <div className={finished ? 'actions' : 'actions is-sticky'}>
        {!started && (
          <button type="button" className="btn btn-primary r28" onClick={start}>
            {hadBone ? 'Start again' : 'Start and fetch a bone'}
          </button>
        )}
        {started && !finished && (
          <button type="button" className="btn btn-primary r28" onClick={() => endSession(task.id, true)}>
            I’m done
          </button>
        )}
        {finished && (
          <>
            <button type="button" className="btn btn-primary r28" onClick={() => startTimer('two', TWO)}>
              Keep going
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
