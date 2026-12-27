import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/**
 * A scrollable screen. Its inner column is always at least as tall as the window.
 * While there is more below, a soft fade keeps the cards apart from the nav.
 */
export function Page({
  name, bg, children, className = '',
}: { name: string; bg: string; children: ReactNode; className?: string }) {
  const page = useRef<HTMLElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)

  useEffect(() => {
    const el = page.current
    if (!el || !inner.current) return
    const check = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 8)
    const sizes = new ResizeObserver(check)
    sizes.observe(el)
    sizes.observe(inner.current)
    el.addEventListener('scroll', check, { passive: true })
    return () => {
      sizes.disconnect()
      el.removeEventListener('scroll', check)
    }
  }, [])

  const background = `var(--bg-${bg})`
  return (
    <>
      <div className="backdrop" style={{ background }} />
      <main ref={page} className={`page page-${name} ${className}`}>
        <div ref={inner} className="page-inner">
          {children}
        </div>
      </main>
      {more && <div className="fade" style={{ color: background }} aria-hidden="true" />}
    </>
  )
}

/** A quiet text button across from the title. */
export type HeaderAction = { label: string; onClick: () => void; pressed?: boolean }

/** Title and subtitle. `base` is the title's baseline in the PDF. */
export function Header({ base, title, sub, action }: { base: number; title: string; sub?: string; action?: HeaderAction }) {
  return (
    <header className={action ? 'header has-action' : 'header'} style={{ '--top': `${base - 28}px` } as CSSProperties}>
      {/* Focus moves here on every new screen, so a screen reader starts at the top. See App. */}
      <h1 className="title" tabIndex={-1}>
        {title}
      </h1>
      {action && (
        <button type="button" className="link header-action" aria-pressed={action.pressed} onClick={action.onClick}>
          {action.label}
        </button>
      )}
      {sub && <p className="subtitle">{sub}</p>}
    </header>
  )
}
