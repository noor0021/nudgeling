import { useEffect, useRef } from 'react'
import { suggestSteps } from '../steps'

const MOST = 6

/**
 * The tiny steps of a task: write them yourself, or let Biscuit suggest some.
 * `asked` counts the suggestions, so asking again gives other ones. Suggestions replace
 * suggestions; what you wrote yourself stays, in front.
 */
export function StepList({
  title, steps, onChange, asked, onAsk,
}: { title: string; steps: string[]; onChange: (steps: string[]) => void; asked: number; onAsk: (asked: number) => void }) {
  const rows = steps.length ? steps : ['']
  const set = (i: number, text: string) => onChange(rows.map((s, k) => (k === i ? text : s)))

  const last = useRef<string[]>([])
  const own = rows.filter((s) => s.trim() && !last.current.includes(s))
  const box = useRef<HTMLDivElement>(null)
  const added = useRef(false)

  function suggest() {
    let next: string[] = []
    let n = asked
    // Steps kept from last time may be the very ones suggested first: then go on to the next ideas.
    while (!next.length && n < asked + 4) next = suggestSteps(title, n++).filter((s) => !own.includes(s)).slice(0, MOST - own.length)
    last.current = next
    onChange([...own, ...next])
    onAsk(n)
  }

  useEffect(() => {
    if (added.current) box.current?.querySelector<HTMLElement>('input:last-of-type')?.focus()
    added.current = false
  }, [rows.length])

  return (
    <div ref={box} className="steps">
      <label className="label" htmlFor="task-step">
        First tiny step <span className="optional">if you like</span>
      </label>
      {rows.map((step, i) => (
        <input
          key={i}
          id={i ? undefined : 'task-step'}
          className="input step-input"
          aria-label={i ? `Step ${i + 1}` : undefined}
          value={step}
          maxLength={60}
          autoComplete="off"
          placeholder={i ? 'And then?' : 'Open your book to chapter 4'}
          onChange={(e) => set(i, e.target.value)}
        />
      ))}
      <div className="step-tools">
        <button type="button" className="chip" disabled={!title.trim() || own.length >= MOST} onClick={suggest}>
          {asked ? 'Other ideas' : 'Break it down for me'}
        </button>
        {rows.length < MOST && rows.at(-1)!.trim() && (
          <button
            type="button"
            className="link"
            onClick={() => {
              added.current = true
              onChange([...rows, ''])
            }}
          >
            Add a step
          </button>
        )}
      </div>
    </div>
  )
}
