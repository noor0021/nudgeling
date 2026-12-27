import { useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import { THOUGHT_LENGTH, doToday, dropThought, parkThoughts } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Stage } from '../components/Scene'
import { useStore } from '../store'

export function Dump() {
  const { dumps } = useStore()
  const [text, setText] = useState('')
  const [said, setSaid] = useState('')
  const [tidying, setTidying] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const tidy = tidying && dumps.length > 0

  function park(e: FormEvent) {
    e.preventDefault()
    if (parkThoughts(text).parked) {
      setText('')
      setSaid('')
    }
    input.current?.focus()
  }

  /** A pasted list becomes one thought for each line. */
  function paste(e: ClipboardEvent) {
    const pasted = e.clipboardData.getData('text')
    if (!/\S\s*\n\s*\S/.test(pasted)) return
    e.preventDefault()
    const { parked, left } = parkThoughts(pasted)
    setSaid(`${parked} thoughts parked.${left ? ` The last ${left} did not fit, paste them again.` : ''}`)
  }

  return (
    <Page name="dump" bg="meadow">
      <Header
        base={80}
        title="Brain dump"
        sub="Park it here and get back to now."
        action={dumps.length ? { label: tidy ? 'Done' : 'Tidy up', onClick: () => setTidying(!tidy) } : undefined}
      />
      <form className="dump-form" onSubmit={park}>
        <label className="label" htmlFor="thought">
          New thought
        </label>
        <input
          id="thought"
          ref={input}
          className="input"
          value={text}
          maxLength={THOUGHT_LENGTH}
          autoComplete="off"
          placeholder="Email the professor"
          onPaste={paste}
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
            {tidy ? (
              <button type="button" className="chip" aria-label={`Let it go: ${d.text}`} onClick={() => dropThought(d.id)}>
                Let it go
              </button>
            ) : (
              <button
                type="button"
                className="chip"
                aria-label={`Do today: ${d.text}`}
                onClick={() => {
                  doToday(d.id)
                  setSaid('')
                }}
              >
                Do today
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="note" role="status">
        {said || (dumps.length === 0 ? 'Nothing parked. Quiet in here.' : '')}
      </p>
      <div className="nav-space" />
      <Stage from={571} to={844} min={0} ground={695} className="wide-only" hills={<Hill y={655} />} />
    </Page>
  )
}
