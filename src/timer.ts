import { useEffect, useState } from 'react'
import { update, useStore, type State } from './store'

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

/** Starts, or resumes from where it was paused. A finished timer starts again. */
export function startTimer(id: string, total: number) {
  update((s) => {
    s.timers[id] = { endsAt: Date.now() + (left(s, id, total) || total), remaining: 0 }
  })
}

export function pauseTimer(id: string) {
  update((s) => {
    const t = s.timers[id]
    if (t?.endsAt && t.endsAt > Date.now()) s.timers[id] = { endsAt: null, remaining: t.endsAt - Date.now() }
  })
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
export function useTimer(id: string, total: number) {
  const s = useStore()
  const [, tick] = useState(0)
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
    running,
    finished: armed && ms === 0,
    paused: !!s.timers[id] && !armed,
    done: 1 - ms / total,
  }
}
