import { useSyncExternalStore } from 'react'

export type Energy = 'low' | 'okay' | 'high'

export type Task = {
  id: string
  title: string
  note: string
  /** optional first tiny step, shown on "Just 2 minutes" */
  step?: string
  /** the day it was marked done */
  doneOn?: string
}

export type TimerState = {
  /** real clock time when it reaches zero, while running */
  endsAt: number | null
  /** ms left while paused */
  remaining: number
}

export type RouteName =
  | 'today' | 'just2' | 'taskform' | 'bones' | 'safe' | 'tools'
  | 'down' | 'focus' | 'dump' | 'habits' | 'buddy' | 'pick' | 'welcome'

export type Route = { name: RouteName; id?: string; tiny?: boolean }

export type State = {
  route: Route
  /** the started "Just 2 minutes" session, if there is one */
  session: { taskId: string; tiny: boolean; day: string } | null
  focusMode: 'focus' | 'break'
  pickId: string | null
  tasks: Task[]
  energy: { day: string; level: Energy } | null
  /** every bone ever fetched. Only ever goes up. */
  bones: number
  /** taskId -> day its last bone was given: one bone per task per day */
  boneGiven: Record<string, string>
  note: string
  dumps: { id: string; text: string }[]
  habits: { id: string; name: string; doneOn?: string }[]
  /** last day the app was used */
  lastVisit: string
  /** demo buttons only: days added to the real clock */
  dayOffset: number
  timers: Record<string, TimerState>
}

const KEY = 'nudgeling.v2'
const DAY = 86_400_000
const AWAY_DAYS = 3

function dayKey(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function daysBetween(a: string, b: string): number {
  const noon = (k: string) => new Date(`${k}T12:00:00`).getTime()
  return Math.round((noon(b) - noon(a)) / DAY)
}

let counter = 0
export const newId = () => `${Date.now().toString(36)}-${counter++}`

/** Sample content from the PDF. The PDF names three tasks; the others are the ones resting. */
function initial(): State {
  const day = dayKey(Date.now())
  return {
    route: { name: 'today' },
    session: null,
    focusMode: 'focus',
    pickId: null,
    tasks: [
      { id: 't1', title: 'Read 2 pages', note: 'Biology, chapter 4', step: 'Open your book to chapter 4' },
      { id: 't2', title: 'Reply to one message', note: 'About 2 minutes', step: 'Open the message and read it' },
      { id: 't3', title: 'Fill your water bottle', note: 'A small win counts', step: 'Pick up your water bottle' },
      { id: 't4', title: 'Tidy one corner', note: 'Just your desk', step: 'Move one thing to where it lives' },
      { id: 't5', title: 'Write one sentence', note: 'For your essay', step: 'Open the document and scroll down' },
      { id: 't6', title: 'Pack your bag', note: 'For tomorrow', step: 'Put one thing in your bag' },
      { id: 't7', title: 'Check your timetable', note: 'A quick look', step: 'Open your timetable' },
      { id: 't8', title: 'Go outside', note: 'Five slow minutes', step: 'Put on your shoes' },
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
      { id: 'h1', name: 'Drink water', doneOn: day },
      { id: 'h2', name: 'Stretch' },
      { id: 'h3', name: 'Take meds' },
      { id: 'h4', name: 'Sleep by 1 am' },
    ],
    lastVisit: day,
    dayOffset: 0,
    timers: {},
  }
}

function parse(raw: string | null): State {
  const base = initial()
  if (!raw) return base
  try {
    const saved = JSON.parse(raw) as Partial<State>
    if (!Array.isArray(saved.tasks) || !Array.isArray(saved.dumps) || !Array.isArray(saved.habits)) return base
    return { ...base, ...saved }
  } catch {
    return base
  }
}

function read(): State {
  try {
    return parse(localStorage.getItem(KEY))
  } catch {
    return initial() // storage blocked: still works, just not saved
  }
}

let state = read()
const listeners = new Set<() => void>()

function commit(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: keep running in memory */
  }
  listeners.forEach((l) => l())
}

export const getState = () => state

/** Today, in the app's clock (the demo buttons can move it forward). */
export const today = () => dayKey(Date.now() + state.dayOffset * DAY)

export function update(change: (draft: State) => void) {
  const draft = structuredClone(state)
  change(draft)
  commit(draft)
}

/**
 * Called when the app is opened or comes back into view. After 3 or more days away
 * it shows "Good to see you"; otherwise it just notes the visit.
 */
export function arrive() {
  const day = today()
  update((s) => {
    const running = Object.values(s.timers).some((t) => t.endsAt && t.endsAt > Date.now())
    if (s.session && s.session.day !== day && !running) {
      s.session = null
      if (s.route.name === 'just2') s.route = { name: 'today' }
    }
    if (daysBetween(s.lastVisit, day) >= AWAY_DAYS) s.route = { name: 'welcome' }
    else s.lastVisit = day
  })
}

/** Demo buttons: move the app's clock forward. */
export function skipDays(days: number) {
  update((s) => {
    s.dayOffset += days
    s.route = { name: 'today' }
    s.session = null
    s.pickId = null
    s.focusMode = 'focus'
    s.timers = {}
  })
  arrive()
}

export function startOver() {
  commit(initial())
}

arrive()

// Two tabs open: follow the one that changed last.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  state = parse(e.newValue)
  listeners.forEach((l) => l())
})

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useStore = () => useSyncExternalStore(subscribe, getState)
