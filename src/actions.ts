import { LIMIT } from './day'
import {
  addDays, getState, newId, today, update,
  type DayLog, type Energy, type Repeat, type Route, type Settings, type State, type Task,
} from './store'
import { MIN, clearTimer, startTimer } from './timer'
import { offerUndo } from './toast'

export function go(route: Route) {
  update((s) => {
    s.route = route
    s.lastVisit = today()
  })
}

/** Today's page of the log, made on first use. */
function logOn(s: State, day = today()): DayLog {
  return (s.log[day] ??= { started: [], done: [], focus: 0 })
}

/* ---------- energy + today ---------- */

export const energyToday = (s: State): Energy | null => (s.energy?.day === today() ? s.energy.level : null)

export function chooseEnergy(level: Energy) {
  update((s) => {
    s.energy = { day: today(), level }
  })
}

export const isDone = (t: Task) => t.doneOn === today()

const isWeekend = (day: string) => [0, 6].includes(new Date(`${day}T12:00:00`).getDay())

/** The first day at or after `day` that suits the repeat. */
const suits = (day: string, repeat: Repeat | undefined): string => {
  let d = day
  while (repeat === 'weekdays' && isWeekend(d)) d = addDays(d, 1)
  return d
}

/**
 * The day a task shows up: today or earlier means now, null means it is finished for good.
 * A task that was not done simply stays. Nothing here can make one late.
 */
export function awakeOn(t: Task): string | null {
  const now = today()
  if (t.from === now && t.doneOn !== now) return now // asked for by hand: wins over the repeat
  if (t.doneOn && !t.repeat) return null
  const next = t.doneOn ? addDays(t.doneOn, t.repeat === 'weekly' ? 7 : 1) : now
  const from = t.from && t.from > next ? t.from : next
  return suits(from > now ? from : now, t.repeat)
}

/**
 * Today's list: as many as your energy allows. The rest are resting, never overdue.
 * `asleep` are the ones that wait for a later day.
 */
export function todayList(s: State) {
  const level = energyToday(s) ?? 'low'
  const now = today()
  const open = s.tasks.filter((t) => isDone(t) || awakeOn(t) === now)
  return {
    level,
    // Something extra that got done stays in sight, below the others.
    visible: open.filter((t, i) => i < LIMIT[level] || isDone(t)),
    resting: open.slice(LIMIT[level]).filter((t) => !isDone(t)),
    asleep: s.tasks.filter((t) => !isDone(t) && (awakeOn(t) ?? now) > now),
  }
}

/** First unfinished task on today's list, or a resting one when the list is all done. */
export function firstUnfinished(s: State): Task | undefined {
  const { visible, resting } = todayList(s)
  return visible.find((t) => !isDone(t)) ?? resting[0]
}

function markDone(s: State, t: Task) {
  if (isDone(t)) return
  t.doneOn = today()
  t.from = undefined
  logOn(s).done.push(t.title)
  if (s.session?.taskId !== t.id) return
  s.session = null
  delete s.timers.two
}

/** A day picked by hand opens the task again: an earlier "done" no longer decides. */
function setDay(t: Task, day: string) {
  t.from = day
  if (!t.repeat || !isDone(t)) t.doneOn = undefined
}

export function toggleDone(id: string) {
  update((s) => {
    const t = s.tasks.find((x) => x.id === id)
    if (!t) return
    if (!isDone(t)) return markDone(s, t)
    t.doneOn = undefined
    t.from = today() // stays in sight, also a weekday task on a Saturday
    const { done } = logOn(s)
    const at = done.lastIndexOf(t.title)
    if (at >= 0) done.splice(at, 1)
  })
}

/* ---------- tasks ---------- */

export type TaskFields = { title: string; note: string; steps: string[]; repeat?: Repeat; from?: string }

/** After an edit you are still on the step you were on, if it is still there. */
function stepAfterEdit(t: Task, steps: string[]): number {
  const at = steps.indexOf(t.steps[t.stepAt])
  if (steps[t.stepAt] === t.steps[t.stepAt] && steps.length) return t.stepAt
  if (at >= 0) return at
  return steps.some((x) => t.steps.includes(x)) ? Math.min(t.stepAt, steps.length - 1) : 0
}

/** New tasks go to the top, so they show even on a low-energy day. */
export function saveTask(id: string | undefined, f: TaskFields): string {
  const made = newId()
  update((s) => {
    const steps = f.steps.map((x) => x.trim()).filter(Boolean)
    const existing = s.tasks.find((t) => t.id === id)
    const fields = {
      title: f.title.trim(),
      note: f.note.trim(),
      steps,
      repeat: f.repeat,
      from: f.from && f.from > today() ? suits(f.from, f.repeat) : undefined,
    }
    if (existing) {
      const log = s.log[today()]
      if (log) for (const list of [log.started, log.done]) list.forEach((x, i) => x === existing.title && (list[i] = fields.title))
      const stepAt = stepAfterEdit(existing, steps)
      // Asked for today by hand: editing the words does not send it back to rest.
      const kept = existing.from === today() ? existing.from : undefined
      Object.assign(existing, fields, { stepAt, from: fields.from ?? kept })
      if (fields.from) setDay(existing, fields.from)
      // No longer repeating: the last round does not count as finished for good.
      else if (!f.repeat && !isDone(existing)) existing.doneOn = undefined
    } else s.tasks.unshift({ id: made, stepAt: 0, ...fields })
  })
  return id ?? made
}

/** For Undo: back where it was, unless it is there again already. */
function putBack<T extends { id: string }>(list: T[], item: T, at: number) {
  if (!list.some((x) => x.id === item.id)) list.splice(Math.min(at, list.length), 0, item)
}

export function deleteTask(id: string) {
  const { tasks, boneGiven } = getState()
  const at = tasks.findIndex((t) => t.id === id)
  if (at < 0) return
  offerUndo('That one is gone.', (s) => {
    putBack(s.tasks, { ...tasks[at] }, at)
    if (boneGiven[id]) s.boneGiven[id] = boneGiven[id]
  })
  update((s) => {
    s.tasks = s.tasks.filter((t) => t.id !== id)
    delete s.boneGiven[id]
    if (s.session?.taskId === id) {
      s.session = null
      delete s.timers.two
    }
    if (s.pickId === id) s.pickId = null
    s.route = { name: 'today' }
  })
}

/** A resting task moves to the top of today, whatever it was waiting for. */
export function bringToToday(id: string) {
  update((s) => {
    const t = s.tasks.find((x) => x.id === id)
    if (!t) return
    setDay(t, today())
    s.tasks = [t, ...s.tasks.filter((x) => x.id !== id)]
  })
}

export function restUntil(id: string, day: string) {
  const before = getState().tasks.find((t) => t.id === id)
  if (!before) return
  const back = suits(day, before.repeat)
  offerUndo(`It comes back ${whenText(back)}.`, (s) => {
    const t = s.tasks.find((x) => x.id === id)
    if (t) Object.assign(t, { from: before.from, doneOn: before.doneOn })
  })
  update((s) => {
    const t = s.tasks.find((x) => x.id === id)
    if (t) setDay(t, back)
    if (s.session?.taskId === id) {
      s.session = null
      delete s.timers.two
    }
    s.route = { name: 'today' }
  })
}

export const tomorrow = () => addDays(today(), 1)

/** "tomorrow", "on Friday" or "on 14 March". */
export function whenText(day: string): string {
  if (day === tomorrow()) return 'tomorrow'
  const soon = day < addDays(today(), 7)
  const d = new Date(`${day}T12:00:00`)
  return `on ${d.toLocaleDateString('en-GB', soon ? { weekday: 'long' } : { day: 'numeric', month: 'long' })}`
}

/* ---------- just 2 minutes ---------- */

export const TWO = 2 * MIN

const lowerFirst = (t: string) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t)

/** "Open your book to chapter 4" becomes "Just open your book". */
export function stepFor(t: Task, tiny: boolean): string {
  const step = t.steps[t.stepAt]
  if (!step) return tiny ? 'Just look at it' : 'Get it in front of you'
  if (!tiny) return step
  const first = step.split(/,| to | and /)[0].trim()
  return /^just /i.test(first) ? first : `Just ${lowerFirst(first)}`
}

export const hasMoreSteps = (t: Task) => t.stepAt < t.steps.length - 1

export const oneThing = (t: Task | undefined) =>
  t ? `One thing: ${lowerFirst(t.title).replace(/[.!?]+$/, '')}.` : 'One thing at a time.'

export const openTask = (id: string, tiny = false) => go({ name: 'just2', id, tiny })

/** "Make it tiny": the first unfinished task, with a smaller step. */
export function makeItTiny(s: State) {
  const t = firstUnfinished(s)
  if (t) openTask(t.id, true)
  else go({ name: 'taskform' })
}

export const hasBoneToday = (s: State, id: string) => s.boneGiven[id] === today()

/** Starting is what earns the bone: it is given at once, one per task per day. */
export function startSession(taskId: string, tiny: boolean) {
  update((s) => {
    s.session = { taskId, tiny, day: today() }
    if (!hasBoneToday(s, taskId)) {
      s.boneGiven[taskId] = today()
      s.bones += 1
      const t = s.tasks.find((x) => x.id === taskId)
      if (t) logOn(s).started.push(t.title)
    }
  })
  clearTimer('two')
  startTimer('two', TWO)
}

/** On to the next tiny step, with a fresh 2 minutes. */
export function nextStep(taskId: string) {
  update((s) => {
    const t = s.tasks.find((x) => x.id === taskId)
    if (t && hasMoreSteps(t)) t.stepAt += 1
    if (s.session) s.session.tiny = false
  })
  clearTimer('two')
  startTimer('two', TWO)
}

export function endSession(taskId: string, done: boolean) {
  update((s) => {
    const t = s.tasks.find((x) => x.id === taskId)
    if (t && done) markDone(s, t)
    s.session = null
    delete s.timers.two
    s.route = { name: 'today' }
  })
}

/* ---------- toolbox ---------- */

const MOST_AT_ONCE = 200
export const THOUGHT_LENGTH = 200

/** One thought, or a pasted list with one thought on each line. */
export function parkThoughts(text: string): { parked: number; left: number } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•–]\s+|\d{1,3}[.)]\s+)?(?:\[[ xX]?\]\s*)?/, '').trim().slice(0, THOUGHT_LENGTH))
    .filter(Boolean)
  const now = lines.slice(0, MOST_AT_ONCE)
  if (now.length)
    update((s) => {
      s.dumps.unshift(...now.map((l) => ({ id: newId(), text: l })))
    })
  return { parked: now.length, left: lines.length - now.length }
}

export function doToday(id: string) {
  const { dumps } = getState()
  const at = dumps.findIndex((x) => x.id === id)
  if (at < 0) return
  const d = dumps[at]
  const taskId = newId()
  update((s) => {
    s.dumps = s.dumps.filter((x) => x.id !== id)
    s.tasks.unshift({ id: taskId, title: d.text, note: 'From your brain dump', steps: [], stepAt: 0 })
  })
  const name = d.text.length > 40 ? `${d.text.slice(0, 40).trimEnd()}…` : d.text
  offerUndo(`“${name}” is on today’s list.`, (s) => {
    s.tasks = s.tasks.filter((t) => t.id !== taskId)
    if (s.session?.taskId === taskId) {
      s.session = null
      delete s.timers.two
    }
    putBack(s.dumps, { ...d }, at)
  })
}

export function dropThought(id: string) {
  const { dumps } = getState()
  const at = dumps.findIndex((d) => d.id === id)
  if (at < 0) return
  offerUndo('Let go.', (s) => putBack(s.dumps, { ...dumps[at] }, at))
  update((s) => {
    s.dumps = s.dumps.filter((d) => d.id !== id)
  })
}

export function toggleHabit(id: string) {
  update((s) => {
    const h = s.habits.find((x) => x.id === id)
    if (h) h.doneOn = h.doneOn === today() ? undefined : today()
  })
}

export const MAX_HABITS = 12

export function addHabit(name: string) {
  const text = name.trim()
  if (!text) return
  update((s) => {
    const same = s.habits.some((h) => h.name.toLowerCase() === text.toLowerCase())
    if (!same && s.habits.length < MAX_HABITS) s.habits.push({ id: newId(), name: text })
  })
}

export function renameHabit(id: string, name: string) {
  if (getState().habits.find((x) => x.id === id)?.name === name.trim()) return
  update((s) => {
    const h = s.habits.find((x) => x.id === id)
    if (h && name.trim()) h.name = name.trim()
  })
}

export function removeHabit(id: string) {
  const { habits } = getState()
  const at = habits.findIndex((h) => h.id === id)
  if (at < 0) return
  offerUndo('Habit removed.', (s) => putBack(s.habits, { ...habits[at] }, at))
  update((s) => {
    s.habits = s.habits.filter((h) => h.id !== id)
  })
}

/** A random unfinished task from today, not the same one twice in a row. */
export function pickOne(s: State): Task | undefined {
  const open = todayList(s).visible.filter((t) => !isDone(t))
  const others = open.filter((t) => t.id !== s.pickId)
  const pool = others.length ? others : open
  const t = pool[Math.floor(Math.random() * pool.length)]
  update((d) => {
    d.pickId = t?.id ?? null
  })
  return t
}

export function setFocusMode(mode: State['focusMode']) {
  update((s) => {
    s.focusMode = mode
  })
}

/** Written once when a work timer ends, on the day it ended. */
export function logFocus(s: State, minutes: number, day: string) {
  logOn(s, day).focus += minutes
}

/* ---------- Biscuit, safe corner, settings ---------- */

export function wear(id: string | null) {
  update((s) => {
    s.wearing = id
  })
}

export function letNoteGo() {
  const { note } = getState()
  offerUndo('It is gone. Biscuit is still here.', (s) => {
    s.note = s.note.trim() ? `${note}\n\n${s.note}` : note
  })
  update((s) => {
    s.note = ''
  })
}

export function setSettings(patch: Partial<Settings>) {
  update((s) => {
    Object.assign(s.settings, patch)
  })
}

export function setSpotify(link: string) {
  update((s) => {
    s.spotify = link
  })
}

/** The end of the first run. */
export function finishHello(route: Route = { name: 'today' }) {
  update((s) => {
    s.met = true
    s.route = route
  })
}

export const soundOn = () => getState().settings.sound
