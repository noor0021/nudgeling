import { useEffect, useRef } from 'react'

const title = () => document.querySelector<HTMLElement>('.screen h1')?.focus({ preventScroll: true })

/**
 * Keeps the keyboard and screen readers in place.
 * A new screen starts at its title. When the focused button goes away (a removed row, Start
 * turning into a clock), focus moves to its neighbour, or to the title, and not to nowhere.
 */
export function useFocus(screen: string) {
  const last = useRef('')

  useEffect(() => {
    if (last.current === screen) return
    last.current = screen
    const at = document.activeElement
    if (!at || at === document.body || !at.closest('.screen')) title()
  }, [screen])

  useEffect(() => {
    let was: Element | null = null
    let near: (Element | null)[] = []
    const note = () => {
      was = document.activeElement
      if (!was || was === document.body) return
      const row = was.closest('li, .edit-row') ?? was
      near = [row.nextElementSibling, row.previousElementSibling, was.closest('.actions')]
    }
    const changed = () => {
      if (document.activeElement !== document.body || !was || was.isConnected) return
      was = null
      for (const n of near) {
        if (!n?.isConnected) continue
        // Buttons only: jumping into a text box would open the keyboard on a phone.
        const button = n.matches('button') ? n : n.matches('.actions') ? n.querySelector('button') : [...n.querySelectorAll('button')].at(-1)
        if (button) return (button as HTMLElement).focus()
      }
      title()
    }
    const watch = new MutationObserver(changed)
    watch.observe(document.querySelector('.app')!, { childList: true, subtree: true })
    document.addEventListener('focusin', note)
    return () => {
      watch.disconnect()
      document.removeEventListener('focusin', note)
    }
  }, [])
}
