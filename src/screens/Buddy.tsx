import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import { useRain } from '../components/useRain'
import { useStore } from '../store'
import { MIN, clearTimer, pauseTimer, startTimer, useTimer } from '../timer'

export function Buddy() {
  const LENGTH = useStore().settings.focusLength * MIN
  const t = useTimer('buddy', LENGTH)
  const rain = useRain()
  return (
    <Page name="buddy" bg="cream">
      <Header
        base={80}
        title="Study buddy"
        sub={t.finished ? `${t.minutes} minutes, side by side. Good work.` : 'You work, Biscuit works beside you.'}
        action={rain}
      />
      <div className="buddy-clock" role="timer">
        {t.text}
      </div>
      <Stage
        from={253} to={620} min={250} ground={556}
        hills={<Hill y={622} />}
      >
        <Puppy y={556} scale={1} pose="laptop" />
      </Stage>
      <div className="m24 stack-bottom">
        <button
          type="button"
          className="btn btn-primary r24 fs16"
          onClick={() => (t.running ? pauseTimer('buddy') : startTimer('buddy', LENGTH))}
        >
          {t.running ? 'Pause' : t.paused ? 'Keep going' : 'Study together'}
        </button>
        <button type="button" className="btn btn-48" onClick={() => clearTimer('buddy')}>
          Reset
        </button>
      </div>
    </Page>
  )
}
