import { useState } from 'react'
import { firstUnfinished, go, hasBoneToday, isDone, makeItTiny, openTask, todayList, toggleDone } from '../actions'
import { Bone } from '../components/Bone'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage, Sun } from '../components/Scene'
import { useStore, type Energy, type Task } from '../store'

const COPY: Record<Energy, { title: string; sub: string }> = {
  low: { title: 'Three bones today', sub: 'Low energy, so just 3 steps.' },
  okay: { title: 'Five bones today', sub: 'Okay energy, so 5 comfy steps.' },
  high: { title: 'Eight bones today', sub: 'High energy, so up to 8 steps.' },
}

function TaskRow({ task, earned }: { task: Task; earned: boolean }) {
  const done = isDone(task)
  return (
    <li className="task">
      <button
        type="button"
        className={done ? 'check is-done' : 'check'}
        aria-pressed={done}
        aria-label={`${task.title}: done`}
        onClick={() => toggleDone(task.id)}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M5 12.5l4.6 4.6L19 7.8" />
        </svg>
      </button>
      <button type="button" className="task-open" onClick={() => openTask(task.id)}>
        <span className="task-text">
          <span className="task-title">{task.title}</span>
          {task.note && <span className="task-note">{task.note}</span>}
        </span>
        <Bone scale={0.6} variant={earned ? 'earned' : 'saved'} />
      </button>
    </li>
  )
}

export function Today() {
  const s = useStore()
  const [showResting, setShowResting] = useState(false)
  const { level, visible, resting } = todayList(s)
  const n = resting.length
  const nothingLeft = !firstUnfinished(s)

  return (
    <Page name="today" bg="meadow" className={visible.length > 5 ? 'has-many' : ''}>
      <Sun x={338} y={46} className="sun-today" />
      <Header base={92} title={COPY[level].title} sub={COPY[level].sub} />
      <ul className="tasks">
        {visible.map((t) => (
          <TaskRow key={t.id} task={t} earned={hasBoneToday(s, t.id)} />
        ))}
        {visible.length === 0 && <li className="card empty">Nothing here yet. One tiny thing is plenty.</li>}
      </ul>
      <p className="resting">
        {n > 0 && `${n} ${n === 1 ? 'task is' : 'tasks are'} resting. `}Nothing is overdue.
      </p>
      <button type="button" className="btn btn-primary r28" onClick={() => makeItTiny(s)}>
        {nothingLeft ? 'Add one tiny task' : 'Make it tiny'}
      </button>
      <div className="links">
        <button type="button" className="link" onClick={() => go({ name: 'taskform' })}>
          Add a task
        </button>
        {n > 0 && (
          <button
            type="button"
            className="link"
            aria-expanded={showResting}
            onClick={() => setShowResting((v) => !v)}
          >
            {showResting ? 'Hide resting' : 'See resting'}
          </button>
        )}
      </div>
      {showResting && n > 0 && (
        <ul className="tasks tasks-resting">
          {resting.map((t) => (
            <TaskRow key={t.id} task={t} earned={hasBoneToday(s, t.id)} />
          ))}
        </ul>
      )}
      <Stage
        from={571} to={844} min={196} ground={695.2} cx={330} boost={1.75}
        hills={
          <>
            <Hill y={582} />
            <Hill y={648} color="var(--hill-dark)" />
          </>
        }
      >
        <Puppy x={330} y={695.2} scale={0.6} />
      </Stage>
    </Page>
  )
}
