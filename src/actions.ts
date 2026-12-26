import { newId, today, update, type Energy, type Route, type State, type Task } from './store'
import { MIN, clearTimer, startTimer } from './timer'

export function go(route: Route) {
  update((s) => {
    s.route = route
    s.lastVisit = today()
  })
}

/* ---------- energy + today ---------- */

export const LIMIT: Record<Energy, number> = { low: 3, okay: 5, high: 8 }

export const energyToday = (s: State): Energy | null => (s.energy?.day === today() ? s.energy.level : null)

export function chooseEnergy(level: Energy) {
  update((s) => {
    s.energy = { day: today(), level }
  })
}

export const isDone = (t: Task) => t.doneOn === today()

/** Today's list: as many as your energy allows. The rest are resting, never overdue. */
export function todayList(s: State) {
  const level = energyToday(s) ?? 'low'
  const open = s.tasks.filter((t) => !t.doneOn || isDone(t))
  return {
    level,
    visible: open.slice(0, LIMIT[level]),
    resting: open.slice(LIMIT[level]).filter((t) => !t.doneOn),
  }
}

/** First unfinished task on today's list, or a resting one when the list is all done. */
export function firstUnfinished(s: State): Task | undefined {
  const { visible, resting } = todayList(s)
  return visible.find((t) => !t.doneOn) ?? resting[0]
}

export function toggleDone(id: string) {
  update((s) => {
    const t = s.tasks.find((x) => x.id === id)
    if (t) t.doneOn = isDone(t) ? undefined : today()
  })
}

/* ---------- tasks ---------- */

export type TaskFields = { title: string; note: string; step: string }

/** New tasks go to the top, so they show even on a low-energy day. */
export function saveTask(id: string | undefined, f: TaskFields) {
  update((s) => {
    const fields = { title: f.title.trim(), note: f.note.trim(), step: f.step.trim() || undefined }
    const existing = s.tasks.find((t) => t.id === id)
    if (existing) Object.assign(existing, fields)
    else s.tasks.unshift({ id: newId(), ...fields })
  })
}

export function deleteTask(id: string) {
  update((s) => {
    s.tasks = s.tasks.filter((t) => t.id !== id)
    delete s.boneGiven[id]
    if (s.session?.taskId === id) s.session = null
    if (s.pickId === id) s.pickId = null
    s.route = { name: 'today' }
  })
}

/* ---------- just 2 minutes ---------- */

export const TWO = 2 * MIN

const lowerFirst = (t: string) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t)

/** "Open your book to chapter 4" becomes "Just open your book". */
export function stepFor(t: Task, tiny: boolean): string {
  if (!t.step) return tiny ? 'Just look at it' : 'Get it in front of you'
  if (!tiny) return t.step
  const first = t.step.split(/,| to | and /)[0].trim()
  return /^just /i.test(first) ? first : `Just ${lowerFirst(first)}`
}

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
    }
  })
  clearTimer('two')
  startTimer('two', TWO)
}

export function endSession(taskId: string, done: boolean) {
  update((s) => {
    const t = s.tasks.find((x) => x.id === taskId)
    if (t && done) t.doneOn = today()
    s.session = null
    delete s.timers.two
    s.route = { name: 'today' }
  })
}

/* ---------- toolbox ---------- */

export function parkThought(text: string) {
  update((s) => {
    s.dumps.unshift({ id: newId(), text: text.trim() })
  })
}

export function doToday(id: string) {
  update((s) => {
    const d = s.dumps.find((x) => x.id === id)
    if (!d) return
    s.dumps = s.dumps.filter((x) => x.id !== id)
    s.tasks.unshift({ id: newId(), title: d.text, note: 'From your brain dump' })
  })
}

export function toggleHabit(id: string) {
  update((s) => {
    const h = s.habits.find((x) => x.id === id)
    if (h) h.doneOn = h.doneOn === today() ? undefined : today()
  })
}

/** A random unfinished task from today, not the same one twice in a row. */
export function pickOne(s: State): Task | undefined {
  const open = todayList(s).visible.filter((t) => !t.doneOn)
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
