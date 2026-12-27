import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MAX_HABITS, addHabit, removeHabit, renameHabit, toggleHabit } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import { HABIT_IDEAS } from '../day'
import { today, useStore, type Habit } from '../store'

/** The name changes when you leave the box, and an empty box keeps the old one. */
function EditRow({ habit }: { habit: Habit }) {
  const [name, setName] = useState(habit.name)
  const latest = useRef(name)
  useEffect(() => {
    latest.current = name
  })
  // Leaving with the Back button does not blur the box.
  useEffect(() => () => renameHabit(habit.id, latest.current), [habit.id])
  return (
    <div className="edit-row">
      <input
        className="input"
        aria-label={`Rename ${habit.name}`}
        value={name}
        maxLength={40}
        autoComplete="off"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={() => {
          renameHabit(habit.id, name)
          setName(name.trim() || habit.name)
        }}
      />
      <button type="button" className="chip" aria-label={`Remove ${habit.name}`} onClick={() => removeHabit(habit.id)}>
        Remove
      </button>
    </div>
  )
}

function AddHabit({ taken }: { taken: string[] }) {
  const [name, setName] = useState('')
  const ideas = HABIT_IDEAS.filter((h) => !taken.includes(h))
  function add(e: FormEvent) {
    e.preventDefault()
    addHabit(name)
    setName('')
    document.getElementById('new-habit')?.focus()
  }
  return (
    <>
      <form className="edit-row" onSubmit={add}>
        <input
          id="new-habit"
          className="input"
          aria-label="New habit"
          value={name}
          maxLength={40}
          autoComplete="off"
          placeholder="Something tiny"
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="chip chip-go">
          Add
        </button>
      </form>
      {ideas.length > 0 && (
        <div className="ideas" role="group" aria-label="Ideas">
          {ideas.map((h) => (
            <button key={h} type="button" className="chip" onClick={() => addHabit(h)}>
              {h}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

export function Habits() {
  const { habits } = useStore()
  const [changing, setChanging] = useState(habits.length === 0)
  const day = today()
  const count = habits.filter((h) => h.doneOn === day).length
  return (
    <Page name="habits" bg="sky">
      <Header
        base={80}
        title="Tiny habits"
        sub="Missed days don’t reset anything."
        action={changing && !habits.length ? undefined : { label: changing ? 'Done' : 'Change', onClick: () => setChanging(!changing) }}
      />
      <div className="habits">
        {changing
          ? habits.map((h) => <EditRow key={h.id} habit={h} />)
          : habits.map((h) => {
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
        {(changing || !habits.length) && habits.length < MAX_HABITS && <AddHabit taken={habits.map((h) => h.name)} />}
      </div>
      <p className="note habits-note" role="status">
        {changing
          ? habits.length
            ? 'Tap Done when it looks right.'
            : 'One is plenty to begin with.'
          : `${count} of ${habits.length} today. Every one counts.`}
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
