import { useEffect, useState } from 'react'
import type { Library } from '../../../shared/types'

/** The library as known by the main process, kept up to date. null while the first scan runs. */
export function useLibrary(): Library | null {
  const [library, setLibrary] = useState<Library | null>(null)
  useEffect(() => {
    const offLibrary = window.api.onLibrary(setLibrary)
    const offMedia = window.api.onMedia((media) =>
      setLibrary((old) => old && { ...old, media: { ...old.media, ...media } })
    )
    window.api.getLibrary().then(setLibrary)
    return () => {
      offLibrary()
      offMedia()
    }
  }, [])
  return library
}
