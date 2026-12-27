import { go, letNoteGo } from '../actions'
import { Header, Page } from '../components/Page'
import { Hill, Puppy, Stage, Sun } from '../components/Scene'
import { update, useStore } from '../store'

export function Safe() {
  const { note } = useStore()
  return (
    <Page name="safe" bg="safe">
      <Sun x={320} y={84} />
      <Header base={148} title="Safe Corner" sub="Biscuit just listens. It stays on your phone." />
      <section className="card safe-card">
        <label className="label" htmlFor="safe-note">
          What’s on your mind?
        </label>
        <textarea
          id="safe-note"
          className="input safe-note"
          value={note}
          placeholder="Write as little as you like"
          onChange={(e) => {
            const text = e.target.value
            update((s) => {
              s.note = text
            })
          }}
        />
      </section>
      <Stage
        from={538} to={712} min={140} ground={709.6} boost={1.35}
        hills={
          <>
            <Hill y={582} color="#D3DCE8" />
            <Hill y={662} color="#C3D3CF" />
          </>
        }
      >
        <Puppy y={709.6} scale={0.8} />
      </Stage>
      <div className="grass">
        <button type="button" className="chip" onClick={() => go({ name: 'breathe' })}>
          Breathe
        </button>
        {note.trim() && (
          <button type="button" className="chip" onClick={letNoteGo}>
            Let it go
          </button>
        )}
        <a className="chip" href="https://findahelpline.com" target="_blank" rel="noreferrer">
          Talk to someone
        </a>
      </div>
    </Page>
  )
}
