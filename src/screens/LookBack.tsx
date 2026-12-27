import { go } from '../actions'
import { Bone } from '../components/Bone'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import { addDays, today, useStore, type DayLog } from '../store'

const EMPTY: DayLog = { started: [], done: [], focus: 0 }
const MOST = 6

const at = (day: string) => new Date(`${day}T12:00:00`)
const things = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function dayName(day: string): string {
  if (day === today()) return 'Today'
  if (day === addDays(today(), -1)) return 'Yesterday'
  const recent = day > addDays(today(), -7)
  return at(day).toLocaleDateString('en-GB', recent ? { weekday: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })
}

/**
 * What did happen, and only that. A day with nothing has no zero, no gap in a line and no
 * comment: there is simply no bone above it.
 */
export function LookBack() {
  const { log } = useStore()
  const week = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6))
  const on = (d: string) => log[d] ?? EMPTY
  const sum = (read: (l: DayLog) => number) => week.reduce((n, d) => n + read(on(d)), 0)
  const started = sum((l) => l.started.length)
  const done = sum((l) => l.done.length)
  const minutes = sum((l) => l.focus)
  const days = Object.keys(log)
    .filter((d) => d <= today() && (log[d].started.length || log[d].done.length || log[d].focus))
    .sort()
    .reverse()
    .slice(0, 30)

  const also = [done && things(done, 'thing finished', 'things finished'), minutes && things(minutes, 'quiet minute', 'quiet minutes')].filter(Boolean)

  return (
    <Page name="lookback" bg="cream">
      <Header
        base={80}
        title="Looking back"
        sub={started ? `You started ${things(started, 'time', 'times')} this week.` : 'A quiet week. Those count too.'}
        action={{ label: 'Back', onClick: () => go({ name: 'bones' }) }}
      />
      <section className="card week" aria-label="Bones in the last seven days">
        <ol className="week-days">
          {week.map((d) => {
            const n = on(d).started.length
            return (
              <li key={d} aria-hidden={!n}>
                <span className="week-bones" aria-hidden="true">
                  {Array.from({ length: Math.min(n, MOST) }, (_, i) => (
                    <Bone key={i} scale={0.5} variant="earned" />
                  ))}
                </span>
                <span className="small" aria-hidden="true">
                  {d === today() ? 'Today' : at(d).toLocaleDateString('en-GB', { weekday: 'short' })}
                </span>
                {n > 0 && <span className="sr-only">{`${dayName(d)}: ${things(n, 'bone', 'bones')}`}</span>}
              </li>
            )
          })}
        </ol>
        {also.length > 0 && <p className="week-also">{also.join(' · ')}</p>}
      </section>
      {days.length > 0 && (
        <ul className="days">
          {days.map((d) => {
            const names = [...new Set([...log[d].done, ...log[d].started])]
            return (
              <li key={d} className="card day">
                <h2 className="row-name">{dayName(d)}</h2>
                <p>{[...names, log[d].focus && `${log[d].focus} quiet minutes`].filter(Boolean).join(', ')}</p>
              </li>
            )
          })}
        </ul>
      )}
      <Stage from={571} to={844} min={210} ground={695.2} boost={1.4} hills={<><Hill y={582} /><Hill y={648} color="var(--hill-dark)" /></>}>
        <Puppy y={695.2} scale={0.7} />
      </Stage>
    </Page>
  )
}
