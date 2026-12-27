import { useEffect, useState, type FormEvent } from 'react'
import { setSpotify } from '../actions'
import { play, stop, type TrackId } from '../audio'
import { Header, Page } from '../components/Page'
import { radioKeys, radioProps } from '../components/radio'
import { Hill, Prop, Puppy, Stage } from '../components/Scene'
import { spotifyPlayer } from '../spotify'
import { useStore } from '../store'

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

/**
 * Spotify without an account here: paste a shared link, and Spotify's own player opens in
 * the page. Nothing is loaded from Spotify until you ask for it on this visit.
 */
function Spotify({ onOpen }: { onOpen: () => void }) {
  const { spotify } = useStore()
  const [view, setView] = useState<'closed' | 'asking' | 'open'>('closed')
  const [link, setLink] = useState('')
  const [wrong, setWrong] = useState(false)
  const player = spotifyPlayer(spotify)

  function open() {
    setView('open')
    onOpen()
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!spotifyPlayer(link)) {
      setWrong(true)
      document.getElementById('spotify-link')?.focus()
      return
    }
    setSpotify(link.trim())
    setLink('')
    setWrong(false)
    open()
  }

  if (view === 'open' && player)
    return (
      <div className="spotify">
        <iframe title="Spotify" src={player} height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />
        <button type="button" className="link link-centre" onClick={() => setView('asking')}>
          Use another link
        </button>
      </div>
    )
  if (view === 'asking')
    return (
      <form className="card spotify-form" onSubmit={submit}>
        <label className="label" htmlFor="spotify-link">
          Paste a Spotify link
        </label>
        <input
          id="spotify-link"
          className="input"
          value={link}
          autoFocus
          autoComplete="off"
          inputMode="url"
          placeholder="open.spotify.com/playlist/…"
          aria-describedby="spotify-help"
          onChange={(e) => setLink(e.target.value)}
        />
        <p id="spotify-help" className="small" role="status">
          {!wrong
            ? 'In Spotify: Share, then Copy link.'
            : /spotify\.link/.test(link)
              ? 'That is a short link. Open it once, then copy the long one from the browser.'
              : 'That one did not open. In Spotify: Share, then Copy link.'}
        </p>
        <button type="submit" className="btn btn-48 btn-primary">
          Open it
        </button>
        <button type="button" className="link link-centre" onClick={() => setView(player ? 'open' : 'closed')}>
          Never mind
        </button>
      </form>
    )
  return (
    <button type="button" className="btn btn-outline" onClick={() => (player ? open() : setView('asking'))}>
      {player ? 'Open my Spotify' : 'Connect Spotify'}
    </button>
  )
}

export function Down() {
  const [track, setTrack] = useState(TRACKS[0])
  const [playing, setPlaying] = useState(false)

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
        <div className="tracks" role="radiogroup" aria-label="App playlist" onKeyDown={radioKeys}>
          {TRACKS.map((t) => (
            <button
              key={t.id}
              type="button"
              {...radioProps(t.id === track.id)}
              className={t.id === track.id ? 'track is-on' : 'track'}
              onClick={() => choose(t)}
            >
              <span className="row-name">{t.name}</span>
              <span className="small">{t.mood}</span>
            </button>
          ))}
        </div>
        <Spotify
          onOpen={() => {
            stop()
            setPlaying(false)
          }}
        />
        <p className="below">
          Still heavy? Tell someone you trust, or{' '}
          <a href="https://findahelpline.com" target="_blank" rel="noreferrer">
            find a free helpline
          </a>
          .
        </p>
      </div>
    </Page>
  )
}
