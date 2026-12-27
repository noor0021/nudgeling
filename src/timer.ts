import { useEffect, useState } from 'react'
import { chime } from './audio'
import { DEMO, dayAt, getState, update, useStore, type RouteName, type State, type TimerState } from './store'
import { sayIfQuiet } from './toast'

/**
 * A running timer is stored as the time it ends, so it stays correct after a
 * refresh or while the tab sleeps. Nothing counts ticks.
 */
export const MIN = 60_000

const left = (s: State, id: string, total: number) => {
  const t = s.timers[id]
  if (!t) return total
  return t.endsAt ? Math.max(0, t.endsAt - Date.now()) : t.remaining
}

const pause = (s: State, id: string) => {
  const t = s.timers[id]
  if (t?.endsAt && t.endsAt > Date.now()) s.timers[id] = { ...t, endsAt: null, remaining: t.endsAt - Date.now() }
}

/** One kind of work at a time, so the same minutes are never counted twice. */
const INSTEAD_OF: Record<string, string[]> = { focus: ['buddy'], buddy: ['focus', 'break'] }

/** Starts, or resumes from where it was paused. A finished timer starts again. */
export function startTimer(id: string, total: number) {
  update((s) => {
    for (const other of INSTEAD_OF[id] ?? []) pause(s, other)
    const ms = left(s, id, total)
    s.timers[id] = { endsAt: Date.now() + (ms || total), remaining: 0, total: (ms && s.timers[id]?.total) || total }
  })
}

export function pauseTimer(id: string) {
  update((s) => pause(s, id))
}

export function clearTimer(id: string) {
  update((s) => {
    delete s.timers[id]
  })
}

export function clock(ms: number): string {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Live view of a timer. Re-renders while it runs. */
export function useTimer(id: string, length: number) {
  const s = useStore()
  const [, tick] = useState(0)
  const total = s.timers[id]?.total || length
  const ms = left(s, id, total)
  const armed = !!s.timers[id]?.endsAt
  const running = armed && ms > 0
  useEffect(() => {
    if (!running) return
    const i = setInterval(() => tick((n) => n + 1), 200)
    return () => clearInterval(i)
  }, [running])
  return {
    ms,
    text: clock(ms),
    minutes: Math.round(total / MIN),
    running,
    finished: armed && ms === 0,
    paused: !!s.timers[id] && !armed,
    done: 1 - ms / total,
  }
}

/* ---------- noticing the end ---------- */

const ENDINGS: Record<string, { name: string; on: RouteName; title: string; body: string }> = {
  two: { name: 'Just 2 minutes', on: 'just2', title: 'That was 2 minutes', body: 'Whatever you pick next is fine.' },
  focus: { name: 'Focus', on: 'focus', title: 'Focus time is done', body: 'That really counts. Rest a little?' },
  break: { name: 'Break', on: 'focus', title: 'Break is over', body: 'Whenever you like. Biscuit is ready.' },
  buddy: { name: 'Study buddy', on: 'buddy', title: 'You worked, side by side', body: 'Good work. Biscuit is stretching.' },
}

async function notify(id: string) {
  const { title, body } = ENDINGS[id]
  const options = { body, icon: `${import.meta.env.BASE_URL}icon-192.png`, tag: `nudgeling-${id}` }
  try {
    // Phones only allow it through the service worker, computers allow both.
    const sw = await navigator.serviceWorker?.getRegistration()
    if (sw) await sw.showNotification(title, options)
    else new Notification(title, options)
  } catch {
    /* not possible here: the chime and the screen still tell */
  }
}

/** Says a timer has ended, once: a chime, a notification if the page is out of sight, a line in the log. */
function noticeEndings() {
  const now = Date.now()
  const ended = Object.entries(getState().timers).filter(([id, t]) => ENDINGS[id] && t.endsAt && t.endsAt <= now && !t.told)
  if (!ended.length) return
  update((s) => {
    for (const [id] of ended) {
      const t = s.timers[id]
      t.told = true
      const stale = now - t.endsAt! >= 2 * MIN && dayAt(t.endsAt!) < dayAt(now)
      if (stale) {
        // Ended on another day with the page closed: written down below, but no news today.
        delete s.timers[id]
        if (id === 'break') s.focusMode = 'focus'
      }
      if (id !== 'focus' && id !== 'buddy') continue
      const day = dayAt(t.endsAt! + (DEMO ? s.dayOffset * 1440 * MIN : 0))
      ;(s.log[day] ??= { started: [], done: [], focus: 0 }).focus += Math.round(t.total / MIN)
    }
  })
  // Opened again long after it ended: the screen says so, but nothing should ring.
  const fresh = ended.filter(([, t]) => now - t.endsAt! < 2 * MIN)
  if (!fresh.length) return
  const { settings, route } = getState()
  for (const [id] of fresh) if (ENDINGS[id].on !== route.name) sayIfQuiet(`${ENDINGS[id].title}.`)
  if (settings.sound) chime()
  if (settings.notify && document.hidden && 'Notification' in window && Notification.permission === 'granted')
    for (const [id] of fresh) void notify(id)
}

const running = (timers: Record<string, TimerState>) =>
  Object.entries(timers).filter(([id, t]) => ENDINGS[id] && t.endsAt && t.endsAt > Date.now())

/** Runs once, in App: watches every timer on every screen, and shows the time in the tab. */
export function useTimerWatch() {
  const { timers } = useStore()

  useEffect(() => {
    let wake = 0
    let lock: WakeLockSentinel | null = null
    let over = false

    const look = () => {
      clearTimeout(wake)
      noticeEndings()
      const soonest = running(getState().timers).sort(([, a], [, b]) => a.endsAt! - b.endsAt!)[0]
      document.title = soonest ? `${clock(soonest[1].endsAt! - Date.now())} · ${ENDINGS[soonest[0]].name}` : 'Nudgeling'
      if (soonest) wake = window.setTimeout(look, Math.min(1000, soonest[1].endsAt! - Date.now() + 20))
    }
    /** Keeps the screen on while a timer runs, where the browser can. */
    const stayAwake = async () => {
      if (!running(getState().timers).length || document.hidden || !navigator.wakeLock || lock) return
      try {
        const got = await navigator.wakeLock.request('screen')
        if (over) void got.release()
        else {
          lock = got
          lock.addEventListener('release', () => (lock = null))
        }
      } catch {
        /* low battery, or not allowed */
      }
    }
    const back = () => {
      look()
      void stayAwake()
    }

    back()
    document.addEventListener('visibilitychange', back)
    return () => {
      over = true
      clearTimeout(wake)
      void lock?.release()
      document.removeEventListener('visibilitychange', back)
    }
  }, [timers])
}
