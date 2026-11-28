import { useEffect, useState } from 'react'

/** A short status message that disappears by itself. */
export function useToast() {
  const [toast, setToast] = useState('')
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 5000)
    return () => clearTimeout(timer)
  }, [toast])
  return [toast, setToast] as const
}
