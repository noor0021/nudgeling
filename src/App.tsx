import { useState } from 'react'
import { Nav, type Tab } from './components/Nav'
import { StyleGuide } from './screens/StyleGuide'
import { dayKey, resetAll, update, useStore } from './store'

const DAY = 86400000

export function App() {
  const s = useStore()
  const [tab, setTab] = useState<Tab>('today')
  void s

  return (
    <div className="stage">
      <div className="phone">
        <StyleGuide />
        <Nav active={tab} onGo={setTab} />
      </div>
      <div className="demo" aria-label="Demo controls">
        <button
          onClick={() =>
            update((st) => {
              st.dayOffset += 1
              st.lastVisit = dayKey(Date.now() + st.dayOffset * DAY)
            })
          }
        >
          Next morning
        </button>
        <button
          onClick={() =>
            update((st) => {
              st.dayOffset += 5
            })
          }
        >
          Come back after 5 days
        </button>
        <button onClick={resetAll}>Start over</button>
      </div>
    </div>
  )
}
