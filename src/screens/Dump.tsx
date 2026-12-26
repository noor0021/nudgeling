import { useRef, useState, type FormEvent } from 'react'
import { doToday, parkThought } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Stage } from '../components/Scene'
import { useStore } from '../store'

export function Dump() {
  const { dumps } = useStore()
  const [text, setText] = useState('')
  const [moved, setMoved] = useState('')
  const input = useRef<HTMLInputElement>(null)

  function park(e: FormEvent) {
    e.preventDefault()
    if (text.trim()) {
      parkThought(text)
      setText('')
      setMoved('')
    }
    input.current?.focus()
  }

  return (
    <Page name="dump" bg="meadow">
      <Header base={80} title="Brain dump" sub="Park it here and get back to now." />
      <form className="dump-form" onSubmit={park}>
        <label className="label" htmlFor="thought">
          New thought
        </label>
        <input
          id="thought"
          ref={input}
          className="input"
          value={text}
          maxLength={80}
          autoComplete="off"
          placeholder="Email the professor"
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="btn btn-primary r24 fs16">
          Park it
        </button>
      </form>
      <ul className="thoughts">
        {dumps.map((d) => (
          <li key={d.id} className="thought">
            <span>{d.text}</span>
            <button
              type="button"
              className="chip"
              aria-label={`Do today: ${d.text}`}
              onClick={() => {
                doToday(d.id)
                setMoved(d.text)
              }}
            >
              Do today
            </button>
          </li>
        ))}
      </ul>
      <p className="note" role="status">
        {moved ? `“${moved}” is on today’s list.` : dumps.length === 0 ? 'Nothing parked. Quiet in here.' : ''}
      </p>
      <div className="nav-space" />
      <Stage from={571} to={844} min={0} ground={695} className="wide-only" hills={<Hill y={655} />} />
    </Page>
  )
}
