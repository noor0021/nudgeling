import { clean, getState, replace, type State } from './store'

/** Hands a file to the browser's own "save" box. Nothing is sent anywhere. */
function save(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/* ---------- backup ---------- */

const stamp = () => new Date().toLocaleDateString('en-CA') // 2026-03-10

export function saveBackup() {
  const data: State = getState()
  save(`nudgeling-${stamp()}.json`, 'application/json', JSON.stringify({ app: 'nudgeling', saved: new Date().toISOString(), data }, null, 1))
}

/** What is inside a backup file, or null when it is something else. */
export function readBackup(text: string): State | null {
  try {
    const file = JSON.parse(text) as { app?: unknown; data?: unknown }
    return file?.app === 'nudgeling' ? clean(file.data) : null
  } catch {
    return null
  }
}

export function restore(data: State) {
  replace({ ...data, met: true, route: { name: 'today' }, session: null, timers: {} })
}

/* ---------- the daily nudge ---------- */

const two = (n: number) => String(n).padStart(2, '0')
const local = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`

/** Calendar files allow 75 bytes on a line. Longer ones go on after a space. */
const fold = (line: string) => line.replace(/(.{70})(?=.)/gu, '$1\r\n ')

/**
 * A daily calendar event with an alarm. A page without a server cannot wake a phone,
 * but the phone's own calendar can, even with the browser closed.
 */
export function nudgeFile(at: string, link: string, now = new Date()): string {
  const [h, m] = at.split(':').map(Number)
  const first = new Date(now)
  first.setHours(h, m, 0, 0)
  if (first <= now) first.setDate(first.getDate() + 1)
  const end = new Date(first.getTime() + 5 * 60_000)
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Nudgeling//Daily nudge//EN',
      'BEGIN:VEVENT',
      'UID:daily-nudge@nudgeling',
      `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
      `DTSTART:${local(first)}`,
      `DTEND:${local(end)}`,
      'RRULE:FREQ=DAILY',
      'SUMMARY:Biscuit is at the door',
      'DESCRIPTION:One tiny thing is enough. Nothing today is okay too.',
      `URL:${link}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Biscuit is at the door',
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  )
}

export function saveNudge(at: string) {
  const link = new URL(`${import.meta.env.BASE_URL}app/`, location.href).href
  save('biscuit-nudge.ics', 'text/calendar', nudgeFile(at, link))
}
