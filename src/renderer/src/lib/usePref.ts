import { useSyncExternalStore } from 'react'
import { parsePref, type Prefs } from './prefs'

const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** For event handlers that only need the value at that moment. */
export const readPref = <K extends keyof Prefs>(key: K): Prefs[K] =>
  parsePref(key, localStorage.getItem(key))

/** A per-user preference in localStorage. All users of a key see a change at once. */
export function usePref<K extends keyof Prefs>(key: K) {
  const value = useSyncExternalStore(subscribe, () => readPref(key))
  const set = (next: Prefs[K]): void => {
    localStorage.setItem(key, JSON.stringify(next))
    listeners.forEach((listener) => listener())
  }
  return [value, set] as const
}
