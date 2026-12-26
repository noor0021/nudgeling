import { Biscuit } from '../components/Biscuit'
import { Bone } from '../components/Bone'
import { Hills, Sun } from '../components/Scenery'

const SWATCHES: [string, string, string?][] = [
  ['#3D405B', 'text', '#fff'],
  ['#FFFDF8', 'paper'],
  ['#4F6F5A', 'green', '#fff'],
  ['#DCEBD9', 'hill light'],
  ['#C9DFC8', 'hill dark'],
  ['#F8E3A1', 'sun'],
  ['#9C8FC4', 'input', '#fff'],
  ['#EAF4F8', 'sky'],
  ['#F3F7EF', 'meadow'],
  ['#FBF6E9', 'cream'],
  ['#F6F4EC', 'linen'],
  ['#E9E6F4', 'safe'],
  ['#E8E2F6', 'lavender'],
  ['#FBF0CC', 'yellow'],
  ['#F8DCD5', 'pink'],
  ['#DDEAF3', 'blue'],
]

export function StyleGuide() {
  return (
    <div className="screen" style={{ background: 'var(--bg-meadow)' }}>
      <Hills top={560} />
      <Sun x={340} y={72} />
      <div className="content">
        <h1 className="title on-top" style={{ paddingTop: 64 }}>
          Style guide
        </h1>
        <p className="subtitle on-top">Biscuit, colors, buttons.</p>

        <div className="swatches on-top">
          {SWATCHES.map(([c, n, fg]) => (
            <div key={c} className="swatch" style={{ background: c, color: fg ?? 'var(--text)' }}>
              {n}
            </div>
          ))}
        </div>

        <div className="stack on-top">
          <button className="btn btn-primary">Start and fetch a bone</button>
          <button className="btn">Not now, that is okay</button>
          <button className="btn btn-outline">Connect Spotify</button>
        </div>

        <div className="on-top" style={{ display: 'flex', alignItems: 'flex-end', gap: 8, marginTop: 18 }}>
          <Biscuit width={110} />
          <Biscuit pose="laptop" width={170} />
          <div style={{ display: 'grid', gap: 6 }}>
            <Bone size={56} />
            <Bone size={56} variant="ghost" rotate={0} />
            <Bone size={56} variant="dashed" rotate={-10} />
          </div>
        </div>
      </div>
    </div>
  )
}
