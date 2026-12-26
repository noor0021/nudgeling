import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * A scrollable screen. Its inner column is always at least as tall as the phone.
 * While there is more below, a soft fade keeps the cards apart from the nav.
 */
export function Page({ bg, children, className = '' }: { bg: string; children: ReactNode; className?: string }) {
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
      <main ref={page} className={`page ${className}`} style={{ background }}>
        <div ref={inner} className="page-inner">
          {children}
        </div>
      </main>
      {more && <div className="fade" style={{ color: background }} aria-hidden="true" />}
    </>
  )
}

/** Title and subtitle. `base` is the title's baseline in the PDF. */
export function Header({ base, title, sub }: { base: number; title: string; sub?: string }) {
  return (
    <header className="header" style={{ paddingTop: base - 28 }}>
      <h1 className="title">{title}</h1>
      {sub && <p className="subtitle">{sub}</p>}
    </header>
  )
}
