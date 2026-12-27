import { go } from '../actions'
import { Bone } from '../components/Bone'
import { Kennel } from '../components/Kennel'
import { Header, Page } from '../components/Page'
import { Hill, Prop, Puppy, Stage } from '../components/Scene'
import { useStore } from '../store'

const SLOTS = 12

export function Bones() {
  const { bones } = useStore()
  const full = bones >= SLOTS
  const filled = Math.min(bones, SLOTS)
  const more = SLOTS - filled

  return (
    <Page name="bones" bg="linen">
      <Header base={84} title="Biscuit’s collection" sub="Every bone is a time you started." />
      <section className="card collection">
        <p className="count">
          <span className="count-n">{bones}</span>
          <span>{bones > SLOTS ? 'bones and counting' : 'of 12 bones'}</span>
        </p>
        <div
          className="bar"
          role="progressbar"
          aria-label="Bones toward the new kennel"
          aria-valuemin={0}
          aria-valuemax={SLOTS}
          aria-valuenow={filled}
        >
          <div style={{ width: `${(filled / SLOTS) * 100}%` }} />
        </div>
        <div className="slots" aria-hidden="true">
          {Array.from({ length: SLOTS }, (_, i) => (
            <div key={i} className={i < filled ? 'slot is-full' : 'slot'}>
              <Bone scale={0.72} rotate={-18} variant={i < filled ? 'saved' : 'empty'} />
            </div>
          ))}
        </div>
      </section>
      <p className="note">
        {full ? 'Biscuit has a new kennel. Saved bones stay.' : `${more} more for a new kennel. Saved bones stay.`}
      </p>
      <Stage
        from={563} to={712} min={140} ground={700.2} cx={225} boost={1.2}
        hills={
          <>
            <Hill y={572} />
            <Hill y={642} color="var(--hill-dark)" />
          </>
        }
      >
        <Puppy x={130} y={700.2} scale={0.72} />
        <Prop x={292} y={648.25}>
          <Kennel isNew={full} />
        </Prop>
      </Stage>
      <div className="grass">
        <button type="button" className="chip" onClick={() => go({ name: 'wardrobe' })}>
          Dress up Biscuit
        </button>
        <button type="button" className="chip" onClick={() => go({ name: 'lookback' })}>
          Look back
        </button>
      </div>
    </Page>
  )
}
