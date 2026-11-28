import { useState } from 'react'

/** A per-user UI preference, remembered in localStorage. */
export function usePref<T extends string | number | boolean>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
      return typeof stored === typeof fallback ? (stored as T) : fallback
    } catch {
      return fallback
    }
  })
  const set = (next: T): void => {
    setValue(next)
    localStorage.setItem(key, JSON.stringify(next))
  }
  return [value, set] as const
}
