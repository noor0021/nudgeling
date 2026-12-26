import { useEffect, useState, type ReactElement } from 'react'
import { energyToday, go } from './actions'
import { Nav } from './components/Nav'
import { Bones } from './screens/Bones'
import { Buddy } from './screens/Buddy'
import { Down } from './screens/Down'
import { Dump } from './screens/Dump'
import { Energy } from './screens/Energy'
import { Focus } from './screens/Focus'
import { Habits } from './screens/Habits'
import { JustTwo } from './screens/JustTwo'
import { Pick } from './screens/Pick'
import { Safe } from './screens/Safe'
import { TaskForm } from './screens/TaskForm'
import { Today } from './screens/Today'
import { Tools } from './screens/Tools'
import { Welcome } from './screens/Welcome'
import { arrive, skipDays, startOver, today, update, useStore, type Route, type RouteName, type State } from './store'

/** Which nav tab is lit on each screen. Screens not listed have no nav, as in the PDF. */
const TAB: Partial<Record<RouteName, RouteName>> = {
  today: 'today', bones: 'bones', safe: 'safe', tools: 'tools', down: 'tools', focus: 'tools',
  dump: 'tools', habits: 'tools', buddy: 'tools', pick: 'tools', welcome: 'tools',
}

function screenFor(s: State): { key: string; el: ReactElement; tab?: RouteName } {
  const { name, id, tiny } = s.route
  const task = s.tasks.find((t) => t.id === id)

  // The day starts with the energy question. A tiny step from "Good to see you" can come first.
  if (!energyToday(s) && !['welcome', 'just2', 'taskform'].includes(name)) return { key: 'energy', el: <Energy /> }

  if (name === 'just2' && task) return { key: `just2-${id}`, el: <JustTwo task={task} tiny={!!tiny} /> }
  if (name === 'taskform') return { key: `form-${id ?? 'new'}`, el: <TaskForm task={task} /> }

  const screens: Partial<Record<RouteName, ReactElement>> = {
    bones: <Bones />, safe: <Safe />, tools: <Tools />, down: <Down />, focus: <Focus />, dump: <Dump />,
    habits: <Habits />, buddy: <Buddy />, pick: <Pick />, welcome: <Welcome />,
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
      const to = (e.state as { route?: Route } | null)?.route
      if (to) update((s) => void (s.route = to))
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
      arrive()
      setDay(day)
    }
    const i = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(i)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
}

export function App() {
  const s = useStore()
  useBackButton(s.route)
  useNewDay()
  const { key, el, tab } = screenFor(s)

  return (
    <div className="app">
      <div key={key} className="screen">
        {el}
      </div>
      <button type="button" className="brand" onClick={() => go({ name: 'today' })}>
        <img src="/favicon.svg" alt="" width="44" height="32" />
        Nudgeling
      </button>
      {tab && <Nav active={tab} />}
      <aside className="demo" aria-label="Demo buttons">
        <button type="button" onClick={() => skipDays(1)}>
          Next morning
        </button>
        <button type="button" onClick={() => skipDays(5)}>
          Come back after 5 days
        </button>
        <button type="button" onClick={startOver}>
          Start over
        </button>
      </aside>
    </div>
  )
}
