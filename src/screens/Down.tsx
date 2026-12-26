import { useEffect, useState } from 'react'
import { play, stop, type TrackId } from '../audio'
import { Header, Page } from '../components/Page'
import { Hill, Prop, Puppy, Stage } from '../components/Scene'

const TRACKS: { id: TrackId; name: string; mood: string }[] = [
  { id: 'soft', name: 'Soft morning', mood: 'Calm' },
  { id: 'puppy', name: 'Puppy steps', mood: 'Upbeat' },
  { id: 'rain', name: 'Rain on leaves', mood: 'Quiet' },
]

function Note() {
  return (
    <svg width="25" height="37" viewBox="84 219 25 37" aria-hidden="true" fill="#9C8FC4">
      <circle cx="90" cy="250" r="6" />
      <path d="M95 250V224L109 219V224L98 228V250Z" />
    </svg>
  )
}

export function Down() {
  const [track, setTrack] = useState(TRACKS[0])
  const [playing, setPlaying] = useState(false)
  const [spotify, setSpotify] = useState(false)

  useEffect(() => stop, [])

  function toggle() {
    if (playing) stop()
    else play(track.id)
    setPlaying(!playing)
  }

  function choose(t: (typeof TRACKS)[number]) {
    setTrack(t)
    if (playing) play(t.id)
  }

  return (
    <Page name="down" bg="down" className={playing ? 'is-playing' : ''}>
      <Header base={72} title="Feeling down?" sub="Here’s some music. Biscuit will jam too." />
      <Stage
        from={115} to={316} min={201} grow={false} ground={291.6} boost={1.2}
        hills={<Hill y={232} />}
      >
        <Puppy y={291.6} scale={0.8} className="jam" />
        <Prop x={96.5} y={237.5} className="note-a">
          <Note />
        </Prop>
        <Prop x={306.5} y={213.5} className="note-b">
          <Note />
        </Prop>
      </Stage>
      <div className="m24">
        <button type="button" className="btn btn-primary r24 fs16" onClick={toggle}>
          {playing ? 'Pause' : 'Play'} {track.name}
        </button>
        <h2 className="playlist-label">App playlist</h2>
        <div className="tracks" role="radiogroup" aria-label="App playlist">
          {TRACKS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={t.id === track.id}
              className={t.id === track.id ? 'track is-on' : 'track'}
              onClick={() => choose(t)}
            >
              <span className="row-name">{t.name}</span>
              <span className="small">{t.mood}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-outline" onClick={() => setSpotify(true)}>
          Connect Spotify
        </button>
        <p className="below" role="status">
          {spotify && (
            <>
              Spotify is not in this prototype.
              <br />
            </>
          )}
          Still heavy? Tell someone you trust.
        </p>
      </div>
    </Page>
  )
}
