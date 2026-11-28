import { useCallback, useEffect, useState } from 'react'
import type { ClipMeta, Library } from '../../../shared/types'

/** The library as known by the main process, kept up to date. null while the first scan runs. */
export function useLibrary() {
  const [library, setLibrary] = useState<Library | null>(null)
  // Local edits win over library snapshots that were sent before the edit arrived.
  const [edits, setEdits] = useState<Record<string, ClipMeta>>({})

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

  const updateMeta = useCallback((id: string, patch: ClipMeta) => {
    setEdits((old) => ({ ...old, [id]: { ...old[id], ...patch } }))
    window.api.updateMeta(id, patch)
  }, [])

  const markSeen = useCallback((ids: string[]) => {
    setEdits((old) => {
      const next = { ...old }
      for (const id of ids) next[id] = { ...next[id], seen: true }
      return next
    })
    window.api.markSeen(ids)
  }, [])

  const metaOf = useCallback(
    (id: string): ClipMeta => ({ ...library?.meta[id], ...edits[id] }),
    [library?.meta, edits]
  )

  return { library, metaOf, updateMeta, markSeen }
}
