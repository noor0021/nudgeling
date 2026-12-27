import { useSyncExternalStore } from 'react'
import { update, type State } from './store'

/** A short message at the bottom of the screen, with at most one thing to do about it. Not saved. */
export type Toast = { id: number; text: string; action?: { label: string; run: () => void } }

const SHOWN_FOR = 10_000
let toast: Toast | null = null
let timer = 0
let count = 0
const listeners = new Set<() => void>()

function show(next: Toast | null) {
  toast = next
  letGo()
  if (!next) clearTimeout(timer)
  listeners.forEach((l) => l())
}

export const hideToast = () => show(null)

/** While someone points at it or has it focused, it stays. */
export const hold = () => clearTimeout(timer)
export function letGo() {
  clearTimeout(timer)
  if (!document.hidden) timer = window.setTimeout(hideToast, SHOWN_FOR)
}

export const say = (text: string, action?: Toast['action']) => show({ id: ++count, text, action })

/** For news that can be missed: it never pushes away an Undo. */
export const sayIfQuiet = (text: string) => {
  if (!toast?.action) say(text)
}

// Nobody reads it while the page is out of sight: the time starts on coming back.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hold()
  else if (toast) letGo()
})

export const sayUndo = (text: string, back: () => void) =>
  say(text, {
    label: 'Undo',
    run: () => {
      hideToast()
      back()
    },
  })

/**
 * Says what was removed and offers it back. `back` puts back only that one thing: whatever
 * was added or written in the meantime must survive.
 */
export const offerUndo = (text: string, back: (draft: State) => void) => sayUndo(text, () => update(back))

export const useToast = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => toast,
  )
