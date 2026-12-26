import { toggleHabit } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import { today, useStore } from '../store'

export function Habits() {
  const { habits } = useStore()
  const day = today()
  const count = habits.filter((h) => h.doneOn === day).length
  return (
    <Page name="habits" bg="sky">
      <Header base={80} title="Tiny habits" sub="Missed days don’t reset anything." />
      <div className="habits">
        {habits.map((h) => {
          const done = h.doneOn === day
          return (
            <button
              key={h.id}
              type="button"
              className={done ? 'habit is-done' : 'habit'}
              aria-pressed={done}
              onClick={() => toggleHabit(h.id)}
            >
              <span className="row-name">{h.name}</span>
              <span className="small">{done ? 'Done today' : 'Tap when done'}</span>
            </button>
          )
        })}
      </div>
      <p className="note habits-note" role="status">
        {count} of {habits.length} today. Every one counts.
      </p>
      <Stage
        from={506} to={844} min={230} ground={699.8} boost={1.65}
        hills={<Hill y={642} />}
      >
        <Puppy y={699.8} scale={0.65} />
      </Stage>
    </Page>
  )
}
