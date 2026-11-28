import { app, BrowserWindow } from 'electron'
import { join } from 'node:path'
import { startLibrary } from './ipc'
import { registerClipScheme } from './protocol'

let win: BrowserWindow | undefined

function createWindow(): void {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 560,
    backgroundColor: '#161826',
    autoHideMenuBar: true,
    webPreferences: { preload: join(__dirname, '../preload/index.js') }
  })

  win.on('closed', () => (win = undefined))
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())

  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(__dirname, '../renderer/index.html'))
}

registerClipScheme()
app.whenReady().then(() => {
  startLibrary(() => win)
  createWindow()
})
app.on('window-all-closed', () => app.quit())
