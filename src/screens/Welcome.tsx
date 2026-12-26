import { go, makeItTiny } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import { getState } from '../store'

export function Welcome() {
  return (
    <Page name="welcome" bg="sky">
      <Header base={100} title="Good to see you" sub="No overdue pile. Nothing to explain." />
      <Stage
        from={143} to={590} min={260} ground={500.4}
        hills={
          <>
            <Hill y={422} />
            <Hill y={488} color="var(--hill-dark)" />
          </>
        }
      >
        <Puppy y={500.4} scale={1.2} />
      </Stage>
      <div className="m24 stack-bottom welcome-actions">
        <button type="button" className="btn btn-primary r28 fs16" onClick={() => makeItTiny(getState())}>
          Try one tiny step
        </button>
        <button type="button" className="btn r28 fs16" onClick={() => go({ name: 'today' })}>
          Just look at today
        </button>
      </div>
    </Page>
  )
}
