const KINDS = 'playlist|album|track|artist|episode|show'

/** The address of Spotify's own player for a shared link, or null if it is not a Spotify link. */
export function spotifyPlayer(link: string): string | null {
  const text = link.trim()
  const m =
    text.match(new RegExp(`^(?:https?://)?open\\.spotify\\.com/(?:intl-[a-z-]+/)?(?:embed/)?(${KINDS})/([A-Za-z0-9]{22})(?:[/?#].*)?$`)) ??
    text.match(new RegExp(`^spotify:(${KINDS}):([A-Za-z0-9]{22})$`))
  return m && `https://open.spotify.com/embed/${m[1]}/${m[2]}`
}
