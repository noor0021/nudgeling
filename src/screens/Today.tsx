import { useState } from 'react'
import {
  awakeOn, bringToToday, firstUnfinished, go, hasBoneToday, isDone, makeItTiny, openTask, todayList, toggleDone, whenText,
} from '../actions'
import { Bone } from '../components/Bone'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage, Sun } from '../components/Scene'
import { LIMIT, todayCopy } from '../day'
import { today, useStore, type Task } from '../store'

const REPEATS = { daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week' }

function Text({ task, note }: { task: Task; note: string }) {
  return (
    <span className="task-text">
      <span className="task-title">{task.title}</span>
      {note && <span className="task-note">{note}</span>}
    </span>
  )
}

function TaskRow({ task, earned, open }: { task: Task; earned: boolean; open: boolean }) {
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
        <Text task={task} note={open ? 'You are on this one' : task.note || (task.repeat ? REPEATS[task.repeat] : '')} />
        <Bone scale={0.6} variant={earned ? 'earned' : 'saved'} />
      </button>
    </li>
  )
}

/** A resting task can be opened, or asked to come to the top of today. */
function RestingRow({ task }: { task: Task }) {
  const wakes = awakeOn(task)
  return (
    <li className="task is-resting">
      <button type="button" className="task-open" onClick={() => openTask(task.id)}>
        <Text task={task} note={wakes && wakes > today() ? `Back ${whenText(wakes)}` : task.note} />
      </button>
      <button type="button" className="chip" aria-label={`Do today: ${task.title}`} onClick={() => bringToToday(task.id)}>
        Do today
      </button>
    </li>
  )
}

export function Today() {
  const s = useStore()
  const [showResting, setShowResting] = useState(false)
  const { level, visible, resting, asleep } = todayList(s)
  const away = [...resting, ...asleep]
  const n = away.length
  const nothingLeft = !firstUnfinished(s)
  const { title, sub } = todayCopy(level, Math.min(visible.length, LIMIT[level]), nothingLeft)

  return (
    <Page name="today" bg="meadow" className={visible.length > 5 ? 'has-many' : ''}>
      <Sun x={338} y={46} className="sun-today" />
      <Header base={92} title={title} sub={sub} />
      <ul className="tasks">
        {visible.map((t) => (
          <TaskRow key={t.id} task={t} earned={hasBoneToday(s, t.id)} open={s.session?.taskId === t.id} />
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
          {away.map((t) => (
            <RestingRow key={t.id} task={t} />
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
