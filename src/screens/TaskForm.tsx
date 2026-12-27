import { useState, type FormEvent } from 'react'
import { deleteTask, go, openTask, restUntil, saveTask, tomorrow } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import { radioKeys, radioProps } from '../components/radio'
import { StepList } from '../components/StepList'
import type { Repeat, Task } from '../store'

const REPEATS: { value: Repeat | undefined; label: string }[] = [
  { value: undefined, label: 'Just once' },
  { value: 'daily', label: 'Every day' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekly', label: 'Every week' },
]

export function TaskForm({ task }: { task?: Task }) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [note, setNote] = useState(task?.note ?? '')
  const [steps, setSteps] = useState(task?.steps ?? [])
  const [asked, setAsked] = useState(0)
  const [repeat, setRepeat] = useState(task?.repeat)
  const [from, setFrom] = useState(task?.from && task.from >= tomorrow() ? task.from : '')
  const [opened, setOpened] = useState(false)
  const more = opened || !!repeat || !!from
  const [confirming, setConfirming] = useState(false)

  const leave = () => (task ? openTask(task.id) : go({ name: 'today' }))

  const save = () => saveTask(task?.id, { title: title.trim() || task!.title, note, steps, repeat, from })

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      document.getElementById('task-title')?.focus()
      return
    }
    save()
    leave()
  }

  return (
    <Page name="form" bg="meadow">
      <div className="topbar">
        <button type="button" className="link" onClick={leave}>
          Back
        </button>
      </div>
      <Header base={141 - 90} title={task ? 'Edit task' : 'Add a task'} sub="Small is good. Biscuit likes small." />
      <form className="form" onSubmit={submit}>
        <label className="label" htmlFor="task-title">
          What is it?
        </label>
        <input
          id="task-title"
          className="input"
          value={title}
          maxLength={60}
          autoComplete="off"
          placeholder="Read 2 pages"
          onChange={(e) => {
            setTitle(e.target.value)
            setAsked(0) // another task, other ideas
          }}
        />
        <label className="label" htmlFor="task-note">
          A little note <span className="optional">if you like</span>
        </label>
        <input
          id="task-note"
          className="input"
          value={note}
          maxLength={60}
          autoComplete="off"
          placeholder="Biology, chapter 4"
          onChange={(e) => setNote(e.target.value)}
        />
        <StepList title={title} steps={steps} onChange={setSteps} asked={asked} onAsk={setAsked} />

        {!more && (
          <button type="button" className="link link-start" onClick={() => setOpened(true)}>
            Repeat it, or let it rest first
          </button>
        )}
        {more && (
          <>
            <span className="label" id="repeat-label">
              How often?
            </span>
            <div className="choices" role="radiogroup" aria-labelledby="repeat-label" onKeyDown={radioKeys}>
              {REPEATS.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  {...radioProps(repeat === r.value)}
                  autoFocus={opened && repeat === r.value}
                  className="choice"
                  onClick={() => setRepeat(r.value)}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <label className="label" htmlFor="task-from">
              Let it rest until <span className="optional">if you like</span>
            </label>
            <input
              id="task-from"
              type="date"
              className="input"
              value={from}
              min={tomorrow()}
              onChange={(e) => setFrom(e.target.value)}
            />
            <p className="small hint">It appears that day. It can never be late.</p>
          </>
        )}

        <button type="submit" className="btn btn-primary r24 form-save">
          {task ? 'Save' : 'Add it'}
        </button>
        {task && !confirming && (
          <>
            <button
              type="button"
              className="link link-centre"
              onClick={() => {
                save()
                restUntil(task.id, tomorrow())
              }}
            >
              Rest until tomorrow
            </button>
            <button type="button" className="link link-centre" onClick={() => setConfirming(true)}>
              Delete this task
            </button>
          </>
        )}
        {task && confirming && (
          <div className="card confirm" role="group" aria-label="Delete this task">
            <p>Let this one go? Your bones stay.</p>
            <div className="pair">
              <button type="button" className="chip" onClick={() => deleteTask(task.id)}>
                Delete it
              </button>
              <button type="button" className="chip" autoFocus onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </div>
          </div>
        )}
      </form>
      <Stage
        from={571} to={844} min={0} ground={695.2} boost={1.2} className="wide-only"
        hills={
          <>
            <Hill y={582} />
            <Hill y={648} color="var(--hill-dark)" />
          </>
        }
      >
        <Puppy y={695.2} scale={0.9} />
      </Stage>
    </Page>
  )
}
