import { go, wear } from '../actions'
import { Biscuit } from '../components/Biscuit'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import { GIFTS } from '../day'
import { useStore } from '../store'

export function Wardrobe() {
  const { bones, wearing } = useStore()
  const next = GIFTS.find((g) => g.at > bones)
  const has = GIFTS.some((g) => g.at <= bones)
  return (
    <Page name="wardrobe" bg="linen">
      <Header
        base={72}
        title="Dress up Biscuit"
        sub={has ? 'Bones brought these. They are his to keep.' : 'Three bones bring the first one.'}
        action={{ label: 'Back', onClick: () => go({ name: 'bones' }) }}
      />
      <Stage from={115} to={316} min={201} grow={false} ground={291.6} boost={1.2} hills={<Hill y={232} />}>
        <Puppy y={291.6} scale={1} />
      </Stage>
      <div className="gifts" role="group" aria-label="Things to wear">
        {GIFTS.map((g) => {
          const mine = g.at <= bones
          const on = wearing === g.id
          return (
            <button
              key={g.id}
              type="button"
              className={on ? 'gift is-on' : 'gift'}
              aria-pressed={mine ? on : undefined}
              disabled={!mine}
              onClick={() => wear(on ? null : g.id)}
            >
              <span className="gift-dog" aria-hidden="true">
                <Biscuit scale={0.5} wearing={g.id} />
              </span>
              <span className="row-name">{g.name}</span>
              <span className="small">{on ? 'Wearing it' : mine ? 'Try it on' : `At ${g.at} bones`}</span>
            </button>
          )
        })}
      </div>
      <p className="note gifts-note">
        {next ? `${next.at - bones} more for the ${next.name.toLowerCase()}. No hurry.` : 'He has everything. Lucky dog.'}
      </p>
      <div className="nav-space" />
    </Page>
  )
}
