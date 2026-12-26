import { useSyncExternalStore } from 'react'

export type Energy = 'low' | 'okay' | 'high'

export type Task = {
  id: string
  title: string
  note: string
  /** optional first tiny step shown on "Just 2 minutes" */
  step?: string
  doneOn?: string
}

export type TimerState = {
  /** ms timestamp when it hits zero, while running */
  endsAt: number | null
  /** ms left while not running */
  remaining: number
}

export type State = {
  tasks: Task[]
  energy: { day: string; level: Energy } | null
  /** bones saved in Biscuit's collection. Never reset. */
  bones: number
  /** taskId -> day a bone was given, one bone per task per day */
  boneGiven: Record<string, string>
  note: string
  dumps: { id: string; text: string }[]
  habits: { id: string; name: string; doneOn?: string }[]
  /** last day the app was opened (YYYY-MM-DD, in demo time) */
  lastVisit: string
  welcomeDismissedOn?: string
  /** demo-only: days added to the real clock */
  dayOffset: number
  timers: Record<string, TimerState>
}

const KEY = 'nudgeling.v1'
const DAY = 86400000

export function dayKey(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** "now", shifted by the demo buttons. */
export function now(): number {
  return Date.now() + state.dayOffset * DAY
}
export function today(): string {
  return dayKey(now())
}

let uid = 0
export const newId = () => `${Date.now().toString(36)}${(uid++).toString(36)}`

function initial(): State {
  const t = (id: string, title: string, note: string, step?: string): Task => ({ id, title, note, step })
  return {
    tasks: [
      t('t1', 'Read 2 pages', 'Biology, chapter 4', 'Open your book to chapter 4'),
      t('t2', 'Reply to one message', 'About 2 minutes', 'Open the message and read it'),
      t('t3', 'Fill your water bottle', 'A small win counts', 'Pick up your water bottle'),
      t('t4', 'Tidy one corner of your desk', 'Just one corner', 'Move one thing to where it lives'),
      t('t5', 'Write one sentence', 'For your essay', 'Open the document'),
      t('t6', 'Put one thing in the laundry', 'Only one', 'Pick up one piece of clothing'),
      t('t7', 'Check tomorrow\u2019s timetable', 'A quick look', 'Open your timetable'),
      t('t8', 'Stretch your shoulders', 'Slow and easy', 'Roll your shoulders back once'),
    ],
    energy: null,
    bones: 7,
    boneGiven: {},
    note: '',
    dumps: [
      { id: 'd1', text: 'Buy a notebook' },
      { id: 'd2', text: 'Call Dad' },
    ],
    habits: [
      { id: 'h1', name: 'Drink water' },
      { id: 'h2', name: 'Stretch' },
      { id: 'h3', name: 'Take meds' },
      { id: 'h4', name: 'Sleep by 1 am' },
    ],
    lastVisit: dayKey(Date.now()),
    dayOffset: 0,
    timers: {},
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initial(), ...JSON.parse(raw) }
  } catch {
    /* fall through to sample content */
  }
  return initial()
}

let state: State = load()
const listeners = new Set<() => void>()

export function getState(): State {
  return state
}

export function update(fn: (s: State) => State | void) {
  const draft = structuredClone(state)
  const next = fn(draft) ?? draft
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: keep running in memory */
  }
  listeners.forEach((l) => l())
}

export function resetAll() {
  state = initial()
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}

export function useStore(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}
