import { Bone } from '../components/Bone'
import { Header, Page } from '../components/Page'
import { Hill, Prop, Puppy, Stage } from '../components/Scene'
import { useStore } from '../store'

const SLOTS = 12

function Kennel({ isNew }: { isNew: boolean }) {
  return (
    <svg width="115" height="91" viewBox="234.5 602.5 115 91.5" role="img" aria-label={isNew ? 'The new kennel' : 'A kennel'}>
      <path d="M248 694V648L292 612L336 648V694Z" fill={isNew ? '#E8E2F6' : '#F4D3C6'} />
      <path
        d="M238 652L292 606L346 652"
        fill="none"
        stroke={isNew ? '#9C8FC4' : '#A98572'}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M276 694V668A16 16 0 0 1 308 668V694Z" fill="#8C6F61" />
      {isNew && (
        <g transform="translate(292 638) scale(.42)">
          <path
            d="M-18-6H18C19-16 33-14 30-4C29.3-2 28-.7 26 0C28 .7 29.3 2 30 4C33 14 19 16 18 6H-18C-19 16-33 14-30 4C-29.3 2-28 .7-26 0C-28-.7-29.3-2-30-4C-33-14-19-16-18-6Z"
            fill="#F8E3A1"
            stroke="#CDB99A"
            strokeWidth="3"
          />
        </g>
      )}
    </svg>
  )
}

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
        from={563} to={844} min={236} ground={700.2} cx={225} boost={1.2}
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
    </Page>
  )
}
