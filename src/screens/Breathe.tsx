import { useEffect, useState } from 'react'
import { go } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Prop, Puppy, Stage } from '../components/Scene'

/** The longer breath out is the calming part. Six rounds make one minute. */
const IN = 4000
const OUT = 6000
const ROUNDS = 6

type Moment = 'ready' | 'in' | 'out' | 'done'

const WORDS: Record<Moment, string> = {
  ready: 'One minute, together',
  in: 'Breathe in',
  out: 'Breathe out',
  done: 'That was a minute',
}

export function Breathe() {
  const [moment, setMoment] = useState<Moment>('ready')
  const [round, setRound] = useState(1)
  const going = moment === 'in' || moment === 'out'

  useEffect(() => {
    if (moment !== 'in' && moment !== 'out') return
    const next = () => {
      if (moment === 'in') setMoment('out')
      else if (round >= ROUNDS) setMoment('done')
      else {
        setRound(round + 1)
        setMoment('in')
      }
    }
    const t = setTimeout(next, moment === 'in' ? IN : OUT)
    return () => clearTimeout(t)
  }, [moment, round])

  function start() {
    setRound(1)
    setMoment('in')
  }

  return (
    <Page name="breathe" bg="safe" className={`is-${moment}`}>
      <Header base={80} title="Breathe with Biscuit" sub="In for 4, out for 6. No wrong way." />
      <p className="breath-word" aria-live="polite">
        {WORDS[moment]}
      </p>
      <Stage
        from={210} to={620} min={250} ground={540} boost={1.1}
        hills={
          <>
            <Hill y={462} color="#D3DCE8" />
            <Hill y={562} color="#C3D3CF" />
          </>
        }
      >
        <Prop x={195} y={468} className="breath">
          <svg width="270" height="270" viewBox="0 0 270 270" aria-hidden="true">
            <circle cx="135" cy="135" r="135" fill="#FFFDF8" opacity="0.5" />
            <circle cx="135" cy="135" r="108" fill="#FFFDF8" opacity="0.6" />
          </svg>
        </Prop>
        <Puppy y={540} scale={1.05} />
      </Stage>
      <div className="m24 stack-bottom">
        <button type="button" className="btn btn-primary r24 fs16" onClick={() => (going ? setMoment('ready') : start())}>
          {going ? 'Stop here, that is okay' : moment === 'done' ? 'One more minute' : 'Start'}
        </button>
        <button type="button" className="btn btn-48" onClick={() => go({ name: 'safe' })}>
          Back to Safe Corner
        </button>
      </div>
    </Page>
  )
}
