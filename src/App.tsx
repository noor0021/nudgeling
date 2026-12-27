import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { energyToday, go, soundOn } from './actions'
import { getCtx } from './audio'
import { playBark } from './bark'
import { PuppyLife } from './components/Biscuit'
import { Nav } from './components/Nav'
import { Oops } from './components/Oops'
import { Toast } from './components/Toast'
import { useFocus } from './components/useFocus'
import { useSettle } from './components/useSettle'
import { Bones } from './screens/Bones'
import { Breathe } from './screens/Breathe'
import { Buddy } from './screens/Buddy'
import { Down } from './screens/Down'
import { Dump } from './screens/Dump'
import { Energy } from './screens/Energy'
import { Focus } from './screens/Focus'
import { Habits } from './screens/Habits'
import { Hello } from './screens/Hello'
import { JustTwo } from './screens/JustTwo'
import { LookBack } from './screens/LookBack'
import { Pick } from './screens/Pick'
import { Safe } from './screens/Safe'
import { Settings } from './screens/Settings'
import { TaskForm } from './screens/TaskForm'
import { Today } from './screens/Today'
import { Tools } from './screens/Tools'
import { Wardrobe } from './screens/Wardrobe'
import { Welcome } from './screens/Welcome'
import { DEMO, arrive, getState, isSaving, skipDays, startOver, today, update, useStore, wasUnreadable, type Route, type RouteName, type State } from './store'
import { useTimerWatch } from './timer'
import { say } from './toast'

/** Which nav tab is lit on each screen. Screens not listed have no nav, as in the PDF. */
const TAB: Partial<Record<RouteName, RouteName>> = {
  today: 'today', bones: 'bones', safe: 'safe', tools: 'tools', down: 'tools', focus: 'tools',
  dump: 'tools', habits: 'tools', buddy: 'tools', pick: 'tools', welcome: 'tools',
  settings: 'tools', wardrobe: 'bones', lookback: 'bones', breathe: 'safe',
}

/** In the middle of these, a new day waits: the energy question comes with the next screen. */
const STAY: RouteName[] = ['focus', 'buddy', 'safe', 'breathe', 'down', 'dump']

function screenFor(s: State, before: RouteName | null): { key: string; el: ReactElement; tab?: RouteName } {
  const { name, id, tiny } = s.route
  const task = s.tasks.find((t) => t.id === id)

  if (!s.met) return { key: 'hello', el: <Hello /> }

  // The day starts with the energy question. A tiny step from "Good to see you" can come first.
  const staying = before === name && STAY.includes(name)
  if (!energyToday(s) && !staying && !['welcome', 'just2', 'taskform'].includes(name)) return { key: 'energy', el: <Energy /> }

  if (name === 'just2' && task) return { key: `just2-${id}`, el: <JustTwo task={task} tiny={!!tiny} /> }
  // Back can lead to the form of a task that is gone: that is Today, not an empty form.
  if (name === 'taskform' && (task || !id)) return { key: `form-${id ?? 'new'}`, el: <TaskForm task={task} /> }

  const screens: Partial<Record<RouteName, ReactElement>> = {
    bones: <Bones />, safe: <Safe />, tools: <Tools />, down: <Down />, focus: <Focus />, dump: <Dump />,
    habits: <Habits />, buddy: <Buddy />, pick: <Pick />, welcome: <Welcome />,
    settings: <Settings />, wardrobe: <Wardrobe />, lookback: <LookBack />, breathe: <Breathe />,
  }
  const el = screens[name]
  return el ? { key: name, el, tab: TAB[name] } : { key: 'today', el: <Today />, tab: 'today' }
}

const same = (a: Route, b: Route | undefined) => !!b && a.name === b.name && a.id === b.id && !!a.tiny === !!b.tiny

/** Lets the browser and phone Back button move between screens. */
function useBackButton(route: Route) {
  useEffect(() => {
    const current = (history.state as { route?: Route } | null)?.route
    if (!current) history.replaceState({ route }, '')
    else if (!same(route, current)) history.pushState({ route }, '')
  }, [route])
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      // Back to the landing page, which may have opened the app in place: see Front.tsx.
      if (!location.pathname.startsWith(`${import.meta.env.BASE_URL}app`)) return location.reload()
      const to = (e.state as { route?: Route } | null)?.route
      // The first run is over: Back goes past it.
      if (to?.name === 'hello' && getState().met) history.back()
      else if (to) update((s) => void (s.route = to))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
}

/** Notices a new day, or a return after days away, while the page stays open. */
function useNewDay() {
  const [, setDay] = useState(today)
  useEffect(() => {
    let day = today()
    const check = () => {
      if (document.hidden || today() === day) return
      day = today()
      arrive(false)
      setDay(day)
    }
    const back = () => {
      if (document.hidden || today() === day) return
      day = today()
      // Half-typed words live only on these two screens.
      arrive(!['taskform', 'dump'].includes(getState().route.name))
      setDay(day)
    }
    const i = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', back)
    return () => {
      clearInterval(i)
      document.removeEventListener('visibilitychange', back)
    }
  }, [])
}

function pet() {
  const ctx = soundOn() ? getCtx() : null
  if (ctx) void ctx.resume().then(() => playBark(ctx, 0.35))
}

/** Once for each visit. */
function firstTime(): boolean {
  try {
    if (sessionStorage.getItem('nudgeling.sample')) return false
    sessionStorage.setItem('nudgeling.sample', 'said')
  } catch {
    /* storage blocked: say it again next time */
  }
  return true
}

/** What a visitor should know at once: this is the sample day, or this browser forgets. */
function useFirstWords() {
  const saving = isSaving()
  useEffect(() => {
    if (saving) return
    if (wasUnreadable()) say('What was saved here could not be read, so nothing new is saved over it.')
    else say('This browser is not saving. A backup in Settings keeps your things.')
  }, [saving])
  useEffect(() => {
    if (!isSaving()) return
    if (wasUnreadable()) say('What was saved here could not be read. It is kept aside, untouched.')
    // Wider screens show the demo buttons, which say enough.
    else if (DEMO && innerWidth < 600 && firstTime()) {
      say('This is a sample day.', { label: 'Start my own', run: () => location.assign('./') })
    }
  }, [])
}

export function App() {
  const s = useStore()
  useBackButton(s.route)
  useNewDay()
  useTimerWatch()
  const before = useRef<RouteName | null>(null)
  const { key, el, tab } = screenFor(s, before.current)
  useEffect(() => {
    before.current = key === 'energy' ? null : s.route.name
  })
  useFocus(key)
  useSettle()
  useFirstWords()
  const life = useMemo(() => ({ wearing: s.wearing, onPet: pet }), [s.wearing])

  return (
    <div className="app">
      <PuppyLife value={life}>
        <div key={key} className="screen">
          <Oops>{el}</Oops>
        </div>
      </PuppyLife>
      <button type="button" className="brand" onClick={() => go({ name: 'today' })}>
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="44" height="32" />
        Nudgeling
      </button>
      {tab && <Nav active={tab} />}
      <Toast />
      {DEMO && <aside className="demo" aria-label="Demo buttons">
        <button type="button" onClick={() => skipDays(1)}>
          Next morning
        </button>
        <button type="button" onClick={() => skipDays(5)}>
          Come back after 5 days
        </button>
        <button type="button" onClick={startOver}>
          Start over
        </button>
      </aside>}
    </div>
  )
}
