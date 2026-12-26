import { useState, type FormEvent } from 'react'
import { deleteTask, go, openTask, saveTask } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import type { Task } from '../store'

export function TaskForm({ task }: { task?: Task }) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [note, setNote] = useState(task?.note ?? '')
  const [step, setStep] = useState(task?.step ?? '')
  const [confirming, setConfirming] = useState(false)

  const leave = () => (task ? openTask(task.id) : go({ name: 'today' }))

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      document.getElementById('task-title')?.focus()
      return
    }
    saveTask(task?.id, { title, note, step })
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
          onChange={(e) => setTitle(e.target.value)}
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
        <label className="label" htmlFor="task-step">
          First tiny step <span className="optional">if you like</span>
        </label>
        <input
          id="task-step"
          className="input"
          value={step}
          maxLength={60}
          autoComplete="off"
          placeholder="Open your book to chapter 4"
          onChange={(e) => setStep(e.target.value)}
        />
        <button type="submit" className="btn btn-primary r24 form-save">
          {task ? 'Save' : 'Add it'}
        </button>
        {task && !confirming && (
          <button type="button" className="link link-centre" onClick={() => setConfirming(true)}>
            Delete this task
          </button>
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
