import { go, makeItTiny } from '../actions'
import { Biscuit } from '../components/Biscuit'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage } from '../components/Scene'
import { getState, useStore, type RouteName } from '../store'

const TILES: { name: string; hint: string; tile: string; to: RouteName | 'tiny' }[] = [
  { name: 'Music', hint: 'Feeling down?', tile: 'lavender', to: 'down' },
  { name: 'Focus timer', hint: '25 min, then rest', tile: 'pink', to: 'focus' },
  { name: 'Body double', hint: 'Study together', tile: 'green', to: 'buddy' },
  { name: 'Pick for me', hint: 'Stuck choosing?', tile: 'yellow', to: 'pick' },
  { name: 'Brain dump', hint: 'Park a thought', tile: 'blue', to: 'dump' },
  { name: 'Habits', hint: 'No streak guilt', tile: 'paper', to: 'habits' },
  { name: 'Welcome back', hint: 'Restart gently', tile: 'pink', to: 'welcome' },
  { name: 'Make it tiny', hint: 'A 2-minute start', tile: 'lavender', to: 'tiny' },
  { name: 'Safe Corner', hint: 'Write it out', tile: 'paper', to: 'safe' },
]

export function Tools() {
  const { focusLength } = useStore().settings
  return (
    <Page name="tools" bg="linen">
      <Header base={80} title="Toolbox" sub="Pick what helps right now." action={{ label: 'Settings', onClick: () => go({ name: 'settings' }) }} />
      <div className="tiles">
        {TILES.map((t) => (
          <button
            key={t.name}
            type="button"
            className="tile"
            style={{ background: `var(--tile-${t.tile})` }}
            onClick={() => (t.to === 'tiny' ? makeItTiny(getState()) : go({ name: t.to }))}
          >
            <span className="tile-name">{t.name}</span>
            <span className="small">{t.to === 'focus' ? `${focusLength} min, then rest` : t.hint}</span>
          </button>
        ))}
        <div className="tile-puppy">
          <Biscuit scale={0.6} />
        </div>
      </div>
      <Stage from={656} to={844} min={120} ground={712} boost={1.3} hills={<Hill y={652} />}>
        {/* Biscuit sits in the last tile on phones, and on the hill when there is room. */}
        <Puppy y={712} scale={0.8} className="roomy-only" />
      </Stage>
    </Page>
  )
}
