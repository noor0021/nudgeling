export type Tab = 'today' | 'tools' | 'bones' | 'safe'

const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tools', label: 'Tools' },
  { id: 'bones', label: 'Bones' },
  { id: 'safe', label: 'Safe' },
]

export function Nav({ active, onGo }: { active: Tab; onGo: (t: Tab) => void }) {
  return (
    <nav className="nav" aria-label="Main">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={`nav-tab${t.id === active ? ' is-active' : ''}`}
          aria-current={t.id === active ? 'page' : undefined}
          onClick={() => onGo(t.id)}
        >
          {t.label}
        </button>
      ))}
    </nav>
  )
}
