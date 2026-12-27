import { go, isDone, openTask, pickOne, todayList } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import { useStore } from '../store'

export function Pick() {
  const s = useStore()
  const open = todayList(s).visible.filter((t) => !isDone(t))
  const picked = open.find((t) => t.id === s.pickId)
  const none = open.length === 0

  return (
    <Page name="pick" bg="meadow">
      <Header base={80} title="Pick for me" sub="No deciding. Just tap." />
      <section className="card pick-card" aria-live="polite">
        <h2>{none ? 'All done for today' : (picked?.title ?? 'Which one first?')}</h2>
        <p>{none ? 'Rest, or add something tiny.' : picked ? picked.note || 'This one is enough.' : 'Let chance choose.'}</p>
      </section>
      <div className="m24 pick-actions">
        {none ? (
          <button type="button" className="btn btn-primary r24 fs16" onClick={() => go({ name: 'taskform' })}>
            Add a task
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-primary r24 fs16" onClick={() => pickOne(s)}>
              {picked ? 'Pick again' : 'Pick for me'}
            </button>
            <button
              type="button"
              className="btn r28 fs16"
              onClick={() => {
                const t = picked ?? pickOne(s)
                if (t) openTask(t.id)
              }}
            >
              Start this one
            </button>
          </>
        )}
      </div>
      <Stage
        from={438} to={844} min={250} ground={679} boost={1.45}
        hills={<Hill y={622} />}
      >
        <Puppy y={679} scale={0.75} />
      </Stage>
    </Page>
  )
}
