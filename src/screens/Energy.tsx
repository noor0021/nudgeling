import { chooseEnergy } from '../actions'
import { Bone } from '../components/Bone'
import { Header, Page } from '../components/Page'
import { Hill, Prop, Puppy, Stage, Sun } from '../components/Scene'
import type { Energy as Level } from '../store'

const LEVELS: { level: Level; name: string; hint: string; tile: string }[] = [
  { level: 'low', name: 'Low', hint: '1–3 tiny steps', tile: 'lavender' },
  { level: 'okay', name: 'Okay', hint: 'A comfy day', tile: 'yellow' },
  { level: 'high', name: 'High', hint: 'Ready for more', tile: 'pink' },
]

export function Energy() {
  return (
    <Page name="energy" bg="sky">
      <Sun x={328} y={196} className="sun-energy" />
      <Header base={100} title="How’s your energy today?" sub="Biscuit is happy with any answer." />
      <Stage
        from={179} to={556} min={180} ground={470}
        hills={
          <>
            <Hill y={332} />
            <Hill y={398} color="var(--hill-dark)" />
          </>
        }
      >
        <Prop x={92} y={462}>
          <Bone scale={0.8} rotate={-18} />
        </Prop>
        <Prop x={304} y={470}>
          <Bone scale={0.7} rotate={22} />
        </Prop>
        <Puppy y={470} scale={1} />
      </Stage>
      <div className="levels">
        {LEVELS.map((l) => (
          <button
            key={l.level}
            type="button"
            className="level"
            style={{ background: `var(--tile-${l.tile})` }}
            onClick={() => chooseEnergy(l.level)}
          >
            <span className="level-name">{l.name}</span>
            <span className="small">{l.hint}</span>
          </button>
        ))}
      </div>
    </Page>
  )
}
