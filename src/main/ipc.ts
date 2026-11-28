import { app, dialog, ipcMain, shell, type BrowserWindow } from 'electron'
import { join } from 'node:path'
import type { Clip, ClipMeta, Library, MediaRecord } from '../shared/types'
import { scanFolders, watchFolders } from './library'
import { MediaService } from './media'
import { registerFileActions } from './files'
import { mergeMeta } from './meta'
import { handleClipProtocol } from './protocol'
import { JsonStore } from './store'

interface Settings {
  folders: string[]
}

/** Owns the clip library and answers the renderer. */
export function startLibrary(getWindow: () => BrowserWindow | undefined): void {
  const userData = app.getPath('userData')
  const settings = new JsonStore<Settings>(join(userData, 'settings.json'), {
    folders: [join(app.getPath('videos'), 'Clips')]
  })
  const meta = new JsonStore<{ clips: Record<string, ClipMeta> }>(join(userData, 'meta.json'), {
    clips: {}
  })
  const media = new MediaService(join(userData, 'cache'))
  const cleared = media.clearTemporary()
  let library: Library = {
    clips: [],
    folders: settings.data.folders,
    missing: [],
    media: {},
    meta: meta.data.clips
  }
  let byId = new Map<string, Clip>()
  let updates: MediaRecord = {}
  let flushTimer: NodeJS.Timeout | undefined

  // Sends probe results in batches, so a big library does not flood the renderer.
  function publishMedia(clip: Clip): void {
    media.request(clip).then(
      (info) => {
        // Skip results that are unchanged or belong to an outdated version of the file.
        if (library.media[clip.id] === info || byId.get(clip.id)?.mtime !== clip.mtime) return
        library.media[clip.id] = info
        updates[clip.id] = info
        flushTimer ??= setTimeout(() => {
          flushTimer = undefined
          getWindow()?.webContents.send('media:changed', updates)
          updates = {}
        }, 250)
      },
      (error: Error) => console.warn(`No media info for ${clip.path}: ${error.message}`)
    )
  }

  let pending: Promise<void> | undefined
  let dirty = false

  // Concurrent calls share one scan loop; a call during a scan triggers one more pass.
  function refresh(): Promise<void> {
    dirty = true
    pending ??= (async () => {
      while (dirty) {
        dirty = false
        const folders = settings.data.folders
        const scan = await scanFolders(folders)
        byId = new Map(scan.clips.map((clip) => [clip.id, clip]))
        const known = Object.entries(library.media).filter(([id]) => byId.has(id))
        library = { ...library, ...scan, folders, media: Object.fromEntries(known) }
      }
      getWindow()?.webContents.send('library:changed', library)
      library.clips.forEach(publishMedia)
    })().finally(() => (pending = undefined))
    return pending
  }

  const first = refresh()
  let stopWatching = watchFolders(settings.data.folders, refresh)

  function setFolders(folders: string[]): Promise<void> {
    settings.data.folders = folders
    settings.save()
    stopWatching()
    stopWatching = watchFolders(folders, refresh)
    return refresh()
  }

  const find = (id: unknown): Clip | undefined => byId.get(id as string)

  handleClipProtocol(find, media)

  ipcMain.handle('library:get', async () => {
    await first
    return library
  })
  ipcMain.handle('folders:add', async () => {
    const result = await dialog.showOpenDialog(getWindow()!, { properties: ['openDirectory'] })
    const [folder] = result.filePaths
    if (folder && !settings.data.folders.includes(folder)) {
      await setFolders([...settings.data.folders, folder])
    }
  })
  ipcMain.handle('folders:remove', (_event, folder: unknown) =>
    setFolders(settings.data.folders.filter((f) => f !== folder))
  )
  ipcMain.handle('meta:update', (_event, id: unknown, patch: unknown) => {
    const clip = find(id)
    if (!clip) return
    meta.data.clips[clip.id] = mergeMeta(meta.data.clips[clip.id] ?? {}, patch)
    meta.save()
  })
  // Many clips at once, written to disk a single time.
  ipcMain.handle('meta:mark-seen', (_event, ids: unknown) => {
    if (!Array.isArray(ids)) return
    for (const clip of ids.map(find)) {
      if (clip) meta.data.clips[clip.id] = { ...meta.data.clips[clip.id], seen: true }
    }
    meta.save()
  })
  ipcMain.handle('media:remux', async (_event, id: unknown) => {
    const clip = find(id)
    if (!clip) return null
    try {
      await cleared
      await media.remux(clip)
      return `clip://remux/${clip.id}?v=${clip.mtime}`
    } catch (error) {
      console.warn(`Remux failed for ${clip.path}: ${(error as Error).message}`)
      return null
    }
  })
  ipcMain.handle('clip:open', async (_event, id: unknown) => {
    const clip = find(id)
    if (clip) await shell.openPath(clip.path)
  })
  registerFileActions(find, media, refresh, cleared)

  ipcMain.handle('storage:info', async () => ({
    version: app.getVersion(),
    cacheBytes: await media.size()
  }))
  ipcMain.handle('storage:rebuild', async () => {
    await media.clear()
    library = { ...library, media: {} }
    await refresh()
    // Resolve only when the new posters exist, so the button and the size shown are true.
    await Promise.allSettled(library.clips.map((clip) => media.request(clip)))
  })
  ipcMain.handle('storage:open', async () => void (await shell.openPath(userData)))
}
