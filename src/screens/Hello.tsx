import { useState, type FormEvent } from 'react'
import { finishHello, go, openTask, saveTask } from '../actions'
import { Header, Page } from '../components/Page'
import { RestoreButton } from '../components/RestoreButton'
import { Hill, Puppy, Stage } from '../components/Scene'
import { suggestSteps } from '../steps'
import { useStore } from '../store'

/**
 * The first run: Biscuit says hello, asks for one thing, and shows how small it can start.
 * Every step can be skipped, and nothing asks who you are. The step is in the route, so Back works.
 */
export function Hello() {
  const { route } = useStore()
  const [title, setTitle] = useState('')
  const at = route.name === 'hello' ? route.id : undefined
  // After a refresh the words are gone: ask again, and wait for the button.
  const [ready, setReady] = useState(false)
  const view = at === 'tiny' && !ready ? 'ask' : at
  const setView = (id: 'ask' | 'tiny') => go({ name: 'hello', id })
  const [asked, setAsked] = useState(0)
  const steps = suggestSteps(title, asked)

  function ask(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return document.getElementById('first-task')?.focus()
    setReady(true)
    setView('tiny')
  }

  function keep(start: boolean) {
    const id = saveTask(undefined, { title, note: '', steps })
    finishHello()
    if (start) openTask(id)
  }

  const hills = (
    <>
      <Hill y={422} />
      <Hill y={488} color="var(--hill-dark)" />
    </>
  )

  if (view === 'ask')
    return (
      <Page key="ask" name="hello" bg="sky">
        <Header base={100} title="What’s been waiting?" sub="One thing is enough. Big or small." />
        <form className="hello-form" onSubmit={ask}>
          <label className="label" htmlFor="first-task">
            The thing you keep not starting
          </label>
          <input
            id="first-task"
            className="input"
            value={title}
            maxLength={60}
            autoFocus
            autoComplete="off"
            placeholder="Write my history essay"
            onChange={(e) => {
              setTitle(e.target.value)
              setAsked(0)
            }}
          />
          <button type="submit" className="btn btn-primary r28 fs16">
            Make it tiny
          </button>
          <button type="button" className="link link-centre" onClick={() => finishHello()}>
            Nothing right now
          </button>
        </form>
        <Stage from={400} to={844} min={200} ground={660} boost={1.2} hills={<><Hill y={582} /><Hill y={648} color="var(--hill-dark)" /></>}>
          <Puppy y={690} scale={0.9} />
        </Stage>
      </Page>
    )

  if (view === 'tiny')
    return (
      <Page key="tiny" name="hello" bg="sky">
        <Header base={100} title="Here’s a tiny way in" sub="Only the first one matters today." />
        <section className="card tiny-card" aria-live="polite">
          <h2>{title.trim()}</h2>
          <ol className="tiny-steps">
            {steps.map((s, i) => (
              <li key={s} className={i ? '' : 'is-first'}>
                {s}
              </li>
            ))}
          </ol>
        </section>
        <div className="m24 hello-actions">
          <button type="button" className="btn btn-primary r28 fs16" onClick={() => keep(true)}>
            Start with the first one
          </button>
          <button type="button" className="btn r28 fs16" onClick={() => keep(false)}>
            Keep it for later
          </button>
          <button type="button" className="link link-centre" onClick={() => setAsked(asked + 1)}>
            Show me other steps
          </button>
        </div>
        <Stage from={571} to={844} min={150} ground={695.2} cx={330} boost={1.75} hills={<><Hill y={582} /><Hill y={648} color="var(--hill-dark)" /></>}>
          <Puppy x={330} y={695.2} scale={0.6} />
        </Stage>
      </Page>
    )

  return (
    <Page key="hello" name="hello" bg="sky">
      <Header base={100} title="Hi, I’m Biscuit" sub="I help you start. Finishing is up to you." />
      <Stage from={143} to={590} min={240} ground={500.4} hills={hills}>
        <Puppy y={500.4} scale={1.2} />
      </Stage>
      <div className="m24 stack-bottom hello-bottom">
        <button type="button" className="btn btn-primary r28 fs16" onClick={() => setView('ask')}>
          Nice to meet you
        </button>
        <a className="btn r28 fs16" href="?demo">
          Show me a sample day
        </a>
        <RestoreButton className="link link-centre">I have a backup</RestoreButton>
      </div>
    </Page>
  )
}
