import { useSyncExternalStore } from 'react'

/** Chrome and Edge offer the app for installing through this event. Safari has no such thing. */
type InstallEvent = Event & { prompt: () => Promise<unknown> }

let offer: InstallEvent | null = null
const listeners = new Set<() => void>()
const set = (e: InstallEvent | null) => {
  offer = e
  listeners.forEach((l) => l())
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  set(e as InstallEvent)
})
window.addEventListener('appinstalled', () => set(null))

export const useInstall = () => {
  const e = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => offer,
  )
  return e && (() => void e.prompt().finally(() => set(null)))
}

export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export const isApplePhone = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
