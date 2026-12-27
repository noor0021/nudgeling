import type { KeyboardEvent } from 'react'

/** Arrow keys inside a radiogroup made of buttons, as with real radio buttons. */
export function radioKeys(e: KeyboardEvent<HTMLElement>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (!step) return
  e.preventDefault()
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=radio]')]
  const next = all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]
  next.focus()
  next.click()
}

/** Tab stops once on the group: at the chosen one. */
export const radioProps = (chosen: boolean) => ({ role: 'radio', 'aria-checked': chosen, tabIndex: chosen ? 0 : -1 }) as const
