import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { join } from 'node:path'
import type { Clip, Library, MediaRecord } from '../shared/types'
import { scanFolders, watchFolders } from './library'
import { MediaService } from './media'
import { handleClipProtocol, registerClipScheme } from './protocol'
import { JsonStore } from './store'

interface Settings {
  folders: string[]
}

let win: BrowserWindow | undefined

function createWindow(): void {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 560,
    backgroundColor: '#0d0e12',
    autoHideMenuBar: true,
    webPreferences: { preload: join(__dirname, '../preload/index.js') }
  })

  win.on('closed', () => (win = undefined))
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())

  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(__dirname, '../renderer/index.html'))
}

function startLibrary(): void {
  const settings = new JsonStore<Settings>(join(app.getPath('userData'), 'settings.json'), {
    folders: [join(app.getPath('videos'), 'Clips')]
  })
  const media = new MediaService(join(app.getPath('userData'), 'cache'))
  let library: Library = { clips: [], folders: settings.data.folders, missing: [], media: {} }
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
          win?.webContents.send('media:changed', updates)
          updates = {}
        }, 250)
      },
      (error: Error) => console.warn(`No media info for ${clip.path}: ${error.message}`)
    )
  }
  let pending: Promise<void> | undefined
  let dirty = false
  let stopWatching = (): void => {}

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
        library = { folders, ...scan, media: Object.fromEntries(known) }
      }
      win?.webContents.send('library:changed', library)
      library.clips.forEach(publishMedia)
    })().finally(() => (pending = undefined))
    return pending
  }

  function setFolders(folders: string[]): Promise<void> {
    settings.data.folders = folders
    settings.save()
    stopWatching()
    stopWatching = watchFolders(folders, refresh)
    return refresh()
  }

  const first = refresh()
  stopWatching = watchFolders(settings.data.folders, refresh)

  handleClipProtocol((id) => byId.get(id), media)

  ipcMain.handle('library:get', async () => {
    await first
    return library
  })
  ipcMain.handle('folders:add', async () => {
    const result = await dialog.showOpenDialog(win!, { properties: ['openDirectory'] })
    const [folder] = result.filePaths
    if (folder && !settings.data.folders.includes(folder)) {
      await setFolders([...settings.data.folders, folder])
    }
  })
  ipcMain.handle('folders:remove', (_event, folder: unknown) =>
    setFolders(settings.data.folders.filter((f) => f !== folder))
  )
}

registerClipScheme()
app.whenReady().then(() => {
  startLibrary()
  createWindow()
})
app.on('window-all-closed', () => app.quit())
