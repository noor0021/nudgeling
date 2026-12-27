import { useSyncExternalStore } from 'react'
import { SAMPLE_TASKS } from './day'

export type Energy = 'low' | 'okay' | 'high'
export type Repeat = 'daily' | 'weekdays' | 'weekly'

export type Task = {
  id: string
  title: string
  note: string
  /** optional tiny steps, in order. The next one shows on "Just 2 minutes". */
  steps: string[]
  /** how many of the steps are behind you */
  stepAt: number
  repeat?: Repeat
  /** resting until this day. It simply appears then, and is never late. */
  from?: string
  /** the day it was marked done */
  doneOn?: string
}

export type TimerState = {
  /** real clock time when it reaches zero, while running */
  endsAt: number | null
  /** ms left while paused */
  remaining: number
  /** ms it was started with */
  total: number
  /** the end was noticed: chimed and written in the log */
  told?: boolean
}

export type RouteName =
  | 'today' | 'just2' | 'taskform' | 'bones' | 'safe' | 'tools'
  | 'down' | 'focus' | 'dump' | 'habits' | 'buddy' | 'pick' | 'welcome'
  | 'hello' | 'wardrobe' | 'lookback' | 'breathe' | 'settings'

export type Route = { name: RouteName; id?: string; tiny?: boolean }

export type Habit = { id: string; name: string; doneOn?: string }
export type Thought = { id: string; text: string }

/** What happened on one day. Only days with something in them exist. */
export type DayLog = { started: string[]; done: string[]; focus: number }

export type Settings = {
  /** barks, chimes. Music has its own button. */
  sound: boolean
  /** minutes */
  focusLength: number
  /** time of the calendar nudge, HH:MM */
  nudgeAt: string
  /** tell me when a timer ends, if the browser allows it */
  notify: boolean
}

export type State = {
  route: Route
  /** false until the first run is finished */
  met: boolean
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
  /** what Biscuit is wearing */
  wearing: string | null
  note: string
  /** a Spotify link the user pasted */
  spotify: string
  dumps: Thought[]
  habits: Habit[]
  log: Record<string, DayLog>
  settings: Settings
  /** last day the app was used */
  lastVisit: string
  /** demo buttons only: days added to the real clock */
  dayOffset: number
  timers: Record<string, TimerState>
}

/** `/app/?demo` is the sample day from the design, kept apart from the user's own data. */
export const DEMO = new URLSearchParams(location.search).has('demo')
const KEY = DEMO ? 'nudgeling.demo' : 'nudgeling.v2'
const DAY = 86_400_000
const AWAY_DAYS = 3
const KEEP_LOG_DAYS = 400

function dayKey(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** A day turns at 4 in the morning: one more page at 1 am still belongs to tonight. */
const TURNS_AT = 4 * 3_600_000
export const dayAt = (ms: number) => dayKey(ms - TURNS_AT)

const noon = (k: string) => new Date(`${k}T12:00:00`).getTime()

export const daysBetween = (a: string, b: string): number => Math.round((noon(b) - noon(a)) / DAY)

/** The day `n` days after `k`, safe across clock changes. */
export const addDays = (k: string, n: number): string => dayKey(noon(k) + n * DAY)

let counter = 0
export const newId = () => `${Date.now().toString(36)}-${counter++}-${Math.random().toString(36).slice(2, 6)}`

function empty(): State {
  return {
    route: { name: 'today' },
    met: false,
    session: null,
    focusMode: 'focus',
    pickId: null,
    tasks: [],
    energy: null,
    bones: 0,
    boneGiven: {},
    wearing: null,
    note: '',
    spotify: '',
    dumps: [],
    habits: [],
    log: {},
    settings: { sound: true, focusLength: 25, nudgeAt: '09:00', notify: false },
    lastVisit: dayAt(Date.now()),
    dayOffset: 0,
    timers: {},
  }
}

/** Sample content from the PDF. The PDF names three tasks; the others are the ones resting. */
function sample(): State {
  const day = dayAt(Date.now())
  const back = (n: number) => addDays(day, -n)
  return {
    ...empty(),
    met: true,
    tasks: SAMPLE_TASKS.map((t) => ({ ...t, steps: [...t.steps] })),
    bones: 7,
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
    log: {
      [back(1)]: { started: ['Read 2 pages', 'Pack your bag'], done: ['Pack your bag'], focus: 25 },
      [back(2)]: { started: ['Go outside'], done: ['Go outside'], focus: 0 },
      [back(4)]: { started: ['Write one sentence', 'Tidy one corner', 'Fill your water bottle'], done: ['Tidy one corner', 'Fill your water bottle'], focus: 50 },
      [back(6)]: { started: ['Check your timetable'], done: ['Check your timetable'], focus: 0 },
    },
  }
}

const initial = () => (DEMO ? sample() : empty())

/* ---------- reading saved data ---------- */

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max = 200): string => (typeof v === 'string' ? v.slice(0, max) : '')
const isDay = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(noon(v)) && dayKey(noon(v)) === v
const day = (v: unknown): string | undefined => (isDay(v) ? v : undefined)
const count = (v: unknown, max = 1e6): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0)
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => str(x)).filter(Boolean).slice(0, 200) : [])
const REPEATS: unknown[] = ['daily', 'weekdays', 'weekly']
const LEVELS: unknown[] = ['low', 'okay', 'high']
export const FOCUS_LENGTHS = [10, 15, 25, 45]

function readTask(v: unknown): Task | null {
  if (!isObject(v) || !str(v.title).trim()) return null
  // Before steps there was one optional `step`.
  const steps = Array.isArray(v.steps) ? strings(v.steps) : strings([v.step])
  return {
    id: str(v.id) || newId(),
    title: str(v.title),
    note: str(v.note),
    steps,
    stepAt: Math.min(count(v.stepAt), Math.max(0, steps.length - 1)),
    repeat: REPEATS.includes(v.repeat) ? (v.repeat as Repeat) : undefined,
    from: day(v.from),
    doneOn: day(v.doneOn),
  }
}

const list = <T extends { id: string }>(v: unknown, read: (x: unknown) => T | null): T[] => {
  const seen = new Set<string>()
  return (Array.isArray(v) ? v : []).flatMap((x) => {
    const item = read(x)
    if (!item) return []
    if (seen.has(item.id)) item.id = newId()
    seen.add(item.id)
    return [item]
  })
}

const entries = <T>(v: unknown, read: (x: unknown) => T | null | undefined): Record<string, T> =>
  Object.fromEntries(
    Object.entries(isObject(v) ? v : {}).flatMap(([k, x]) => {
      const item = read(x)
      return item == null || k === '__proto__' ? [] : [[k, item]]
    }),
  )

/**
 * Turns saved or restored data into a complete State. Every field is checked, so an older
 * version, a hand-edited backup or a half-written save can never crash a screen.
 * Null when it is not Nudgeling data at all.
 */
export function clean(saved: unknown): State | null {
  if (!isObject(saved) || !Array.isArray(saved.tasks) || !Array.isArray(saved.dumps) || !Array.isArray(saved.habits)) return null
  const base = empty()
  const route = isObject(saved.route) ? saved.route : {}
  const energy = isObject(saved.energy) ? saved.energy : {}
  const session = isObject(saved.session) ? saved.session : {}
  const settings = isObject(saved.settings) ? saved.settings : {}
  return {
    route: { name: (str(route.name) || 'today') as RouteName, id: str(route.id) || undefined, tiny: route.tiny === true || undefined },
    // Data from before the first run existed belongs to someone who already uses the app.
    met: saved.met !== false,
    session:
      str(session.taskId) && isDay(session.day) ? { taskId: str(session.taskId), tiny: session.tiny === true, day: session.day } : null,
    focusMode: saved.focusMode === 'break' ? 'break' : 'focus',
    pickId: str(saved.pickId) || null,
    tasks: list(saved.tasks, readTask),
    energy: isDay(energy.day) && LEVELS.includes(energy.level) ? { day: energy.day, level: energy.level as Energy } : null,
    bones: count(saved.bones),
    boneGiven: entries(saved.boneGiven, day),
    wearing: str(saved.wearing) || null,
    note: str(saved.note, 200_000),
    spotify: str(saved.spotify),
    dumps: list(saved.dumps, (v) => (isObject(v) && str(v.text).trim() ? { id: str(v.id) || newId(), text: str(v.text) } : null)),
    habits: list(saved.habits, (v) =>
      isObject(v) && str(v.name).trim() ? { id: str(v.id) || newId(), name: str(v.name), doneOn: day(v.doneOn) } : null,
    ),
    log: Object.fromEntries(
      Object.entries(entries(saved.log, (v): DayLog | null => (isObject(v) ? { started: strings(v.started), done: strings(v.done), focus: count(v.focus) } : null)))
        .filter(([k]) => isDay(k)),
    ),
    settings: {
      sound: settings.sound !== false,
      focusLength: FOCUS_LENGTHS.includes(settings.focusLength as number) ? (settings.focusLength as number) : base.settings.focusLength,
      nudgeAt: /^([01]\d|2[0-3]):[0-5]\d$/.test(str(settings.nudgeAt)) ? str(settings.nudgeAt) : base.settings.nudgeAt,
      notify: settings.notify === true,
    },
    lastVisit: day(saved.lastVisit) ?? base.lastVisit,
    dayOffset: DEMO ? count(saved.dayOffset) : 0,
    timers: entries(saved.timers, (v): TimerState | null =>
      isObject(v) ? { endsAt: count(v.endsAt, 1e14) || null, remaining: count(v.remaining, DAY), total: count(v.total, DAY), told: v.told === true || undefined } : null,
    ),
  }
}

function parse(raw: string | null): State | null {
  if (!raw) return null
  try {
    return clean(JSON.parse(raw))
  } catch {
    return null
  }
}

let blocked = false
let unreadable = false
/** Something was saved here that made no sense. It is kept aside. */
export const wasUnreadable = () => unreadable

function read(): State {
  try {
    const raw = localStorage.getItem(KEY)
    const saved = parse(raw)
    if (raw && !saved) {
      // Never write over something we could not read. No room for a copy: then do not save at all.
      unreadable = blocked = true
      localStorage.setItem(`${KEY}.unreadable`, raw)
      blocked = false
    }
    return saved ?? initial()
  } catch {
    return initial() // storage blocked: still works, just not saved
  }
}

/* ---------- the store ---------- */

let state = read()
let saving = true
const listeners = new Set<() => void>()

function commit(next: State) {
  state = next
  try {
    if (blocked) throw new Error('would lose what is there')
    localStorage.setItem(KEY, JSON.stringify(state))
    saving = true
  } catch {
    saving = false // storage full or blocked: keep running in memory, and say so in Settings
  }
  listeners.forEach((l) => l())
}

export const getState = () => state
export const isSaving = () => saving

/** Today, in the app's clock (the demo buttons can move it forward). */
export const today = () => dayAt(Date.now() + state.dayOffset * DAY)

export function update(change: (draft: State) => void) {
  const draft = structuredClone(state)
  change(draft)
  commit(draft)
}

/** Puts a whole state in place: undo, restore, start over. */
export function replace(next: State) {
  commit(next)
}

/**
 * Called when the app is opened, comes back into view on another day, or stays open while the
 * day turns. After 3 or more days away it shows "Good to see you"; otherwise it notes the visit.
 * Opening it on a new day starts at Today, but a screen in use is never taken away.
 */
export function arrive(opening = true) {
  const now = today()
  update((s) => {
    const running = Object.values(s.timers).some((t) => t.endsAt && t.endsAt > Date.now())
    const two = s.timers.two?.endsAt
    if (s.session && s.session.day !== now && !(two && two > Date.now())) {
      s.session = null
      if (s.route.name === 'just2') s.route = { name: 'today' }
    }
    if (s.lastVisit !== now) {
      if (opening && s.met && !running) s.route = { name: 'today' }
      for (const [id, t] of Object.entries(s.timers)) if (t.told && t.endsAt && dayAt(t.endsAt) < dayAt(Date.now())) delete s.timers[id]
      if (!s.timers.break) s.focusMode = 'focus'
      // The next round of a repeating task begins at its first step: once, on the first visit after it was done.
      for (const t of s.tasks) if (t.repeat && t.doneOn && t.doneOn < now && t.doneOn >= s.lastVisit) t.stepAt = 0
    }
    const oldest = addDays(now, -KEEP_LOG_DAYS)
    for (const k of Object.keys(s.log)) if (k < oldest) delete s.log[k]
    if (s.met && daysBetween(s.lastVisit, now) >= AWAY_DAYS) s.route = { name: 'welcome' }
    else s.lastVisit = now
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

/** Back to the very beginning: the sample day in the demo, the first run otherwise. */
export function startOver() {
  try {
    localStorage.removeItem(`${KEY}.unreadable`)
    blocked = false
  } catch {
    /* storage blocked: there is nothing there */
  }
  commit(initial())
}

arrive()

// Two tabs open: share the data, but let each tab stay on its own screen.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  const theirs = parse(e.newValue)
  if (!theirs) return
  state = { ...theirs, route: theirs.met === state.met ? state.route : theirs.route }
  listeners.forEach((l) => l())
})

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useStore = () => useSyncExternalStore(subscribe, getState)
