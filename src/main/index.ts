import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { join } from 'node:path'
import type { Library } from '../shared/types'
import { scanFolders, watchFolders } from './library'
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
  let library: Library = { clips: [], folders: settings.data.folders, missing: [] }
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
        library = { folders, ...(await scanFolders(folders)) }
      }
      win?.webContents.send('library:changed', library)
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

app.whenReady().then(() => {
  startLibrary()
  createWindow()
})
app.on('window-all-closed', () => app.quit())
