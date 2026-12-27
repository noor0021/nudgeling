import { useEffect } from 'react'

/** Longer than the gap in a double tap, shorter than a second thought. */
const SETTLES_IN = 350

/**
 * A double tap must not press two buttons. When a button goes away on its tap (Start becomes
 * "I'm done", a row leaves the list), whatever slides into its place waits a moment.
 */
export function useSettle() {
  useEffect(() => {
    const root = document.documentElement
    let timer = 0
    const tapped = (e: MouseEvent) => {
      const button = e.target instanceof Element && e.target.closest('button')
      if (!button) return
      setTimeout(() => {
        if (button.isConnected) return
        root.classList.add('is-settling')
        clearTimeout(timer)
        timer = window.setTimeout(() => root.classList.remove('is-settling'), SETTLES_IN)
      })
    }
    /** A held Enter would press one button after the other. */
    const held = (e: KeyboardEvent) => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target instanceof HTMLButtonElement) e.preventDefault()
    }
    document.addEventListener('click', tapped)
    document.addEventListener('keydown', held)
    return () => {
      document.removeEventListener('click', tapped)
      document.removeEventListener('keydown', held)
      clearTimeout(timer)
      root.classList.remove('is-settling')
    }
  }, [])
}
