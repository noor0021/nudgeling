import { go } from '../actions'
import type { RouteName } from '../store'

const TABS: { name: RouteName; label: string }[] = [
  { name: 'today', label: 'Today' },
  { name: 'tools', label: 'Tools' },
  { name: 'bones', label: 'Bones' },
  { name: 'safe', label: 'Safe' },
]

export function Nav({ active }: { active: RouteName }) {
  return (
    <nav className="nav" aria-label="Main">
      {TABS.map((t) => (
        <button
          key={t.name}
          type="button"
          className={t.name === active ? 'nav-tab is-active' : 'nav-tab'}
          aria-current={t.name === active ? 'page' : undefined}
          onClick={() => go({ name: t.name })}
        >
          {t.label}
        </button>
      ))}
    </nav>
  )
}
