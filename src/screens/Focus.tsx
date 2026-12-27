import { firstUnfinished, oneThing, setFocusMode } from '../actions'
import { Header, Page } from '../components/Page'
import { useRain } from '../components/useRain'
import { Hill, Puppy, Stage } from '../components/Scene'
import { useStore } from '../store'
import { MIN, clearTimer, pauseTimer, startTimer, useTimer } from '../timer'

const R = 128
const AROUND = 2 * Math.PI * R

export function Focus() {
  const s = useStore()
  const mode = s.focusMode
  const { focusLength } = s.settings
  const LENGTH = { focus: focusLength * MIN, break: 5 * MIN }
  const rain = useRain()
  const resting = mode === 'break'
  const t = useTimer(mode, LENGTH[mode])

  /** Focus keeps its place while you rest, unless it had already finished. */
  function takeBreak() {
    if (t.finished) clearTimer('focus')
    else pauseTimer('focus')
    clearTimer('break')
    setFocusMode('break')
    startTimer('break', LENGTH.break)
  }

  function backToFocus() {
    clearTimer('break')
    setFocusMode('focus')
  }

  const sub = resting
    ? t.finished
      ? 'Break is over, whenever you like.'
      : 'Break time. Biscuit is resting too.'
    : t.finished
      ? `${t.minutes} minutes. That really counts.`
      : oneThing(firstUnfinished(s))

  function main() {
    if (t.running) pauseTimer(mode)
    else if (t.finished) (resting ? backToFocus : takeBreak)()
    else startTimer(mode, LENGTH[mode])
  }
  const mainLabel = t.running
    ? 'Pause'
    : t.finished
      ? resting
        ? 'Back to focus'
        : 'Take a 5-minute break'
      : t.paused
        ? 'Keep going'
        : 'Start'

  return (
    <Page name="focus" bg="cream" className="one-line-sub">
      <Header base={80} title="Focus time" sub={sub} action={rain} />
      <div className="ring">
        <svg viewBox="0 0 270 270" aria-hidden="true">
          <circle cx="135" cy="135" r={R} fill="#FFFDF8" stroke="#DCEBD9" strokeWidth="14" />
          {t.done > 0 && (
            <circle
              cx="135"
              cy="135"
              r={R}
              fill="none"
              stroke="#6E9479"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={`${t.done * AROUND} ${AROUND}`}
              transform="rotate(-90 135 135)"
            />
          )}
        </svg>
        <div className="ring-clock" role="timer">
          {t.text}
        </div>
      </div>
      <Stage
        from={435} to={620} min={124} ground={589} boost={1.45}
        hills={<Hill y={622} />}
      >
        <Puppy y={589} scale={0.75} />
      </Stage>
      <div className="m24 stack-bottom">
        <button type="button" className="btn btn-primary r24 fs16" onClick={main}>
          {mainLabel}
        </button>
        <div className="pair">
          <button type="button" className="btn btn-48" onClick={() => clearTimer(mode)}>
            Reset
          </button>
          <button
            type="button"
            className="btn btn-48"
            onClick={resting ? backToFocus : takeBreak}
          >
            {resting ? `Focus ${focusLength}` : 'Break 5'}
          </button>
        </div>
      </div>
    </Page>
  )
}
