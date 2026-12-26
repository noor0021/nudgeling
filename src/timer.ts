import { useEffect, useState } from 'react'
import { update, useStore, type TimerState } from './store'

/**
 * Timers are stored as an end timestamp, so they stay correct after a refresh
 * (and while the tab sleeps). Nothing counts ticks.
 */
export const fresh = (ms: number): TimerState => ({ endsAt: null, remaining: ms })

export function msLeft(t: TimerState | undefined, fallback: number, at = Date.now()): number {
  if (!t) return fallback
  return t.endsAt ? Math.max(0, t.endsAt - at) : t.remaining
}

export function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000)
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export function startTimer(id: string, ms: number) {
  update((s) => {
    const cur = s.timers[id]
    const left = cur ? (cur.endsAt ? Math.max(0, cur.endsAt - Date.now()) : cur.remaining) : ms
    s.timers[id] = { endsAt: Date.now() + (left > 0 ? left : ms), remaining: 0 }
  })
}

export function pauseTimer(id: string) {
  update((s) => {
    const cur = s.timers[id]
    if (cur?.endsAt) s.timers[id] = { endsAt: null, remaining: Math.max(0, cur.endsAt - Date.now()) }
  })
}

export function resetTimer(id: string, ms: number) {
  update((s) => {
    s.timers[id] = fresh(ms)
  })
}

/** Live view of one timer, ticking while it runs. */
export function useTimer(id: string, ms: number) {
  const t = useStore().timers[id]
  const [, tick] = useState(0)
  const armed = !!t?.endsAt
  const left = msLeft(t, ms)
  const finished = armed && left === 0
  useEffect(() => {
    if (!armed || finished) return
    const i = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(i)
  }, [armed, finished])
  return { left, running: armed && !finished, finished, started: !!t }
}
