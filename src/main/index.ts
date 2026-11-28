import { app, BrowserWindow, Menu } from 'electron'
import { join } from 'node:path'
import { registerAutostart } from './autostart'
import { startLibrary } from './ipc'
import { registerClipScheme } from './protocol'
import { rememberWindow } from './window-state'

let win: BrowserWindow | undefined

function createWindow(): void {
  const state = rememberWindow()
  win = new BrowserWindow({
    ...state.bounds,
    minWidth: 900,
    minHeight: 560,
    backgroundColor: '#161826',
    autoHideMenuBar: true,
    // The page draws the title bar; Windows still provides its own window buttons.
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#00000000', symbolColor: '#ffffff', height: 52 },
    webPreferences: { preload: join(__dirname, '../preload/index.js') }
  })

  state.track(win)
  win.on('closed', () => (win = undefined))
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())

  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(__dirname, '../renderer/index.html'))
}

// A second start only brings the running window to the front.
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (win?.isMinimized()) win.restore()
    win?.focus()
  })
  registerClipScheme()
  app.whenReady().then(() => {
    if (app.isPackaged) Menu.setApplicationMenu(null)
    registerAutostart()
    startLibrary(() => win)
    createWindow()
  })
  app.on('window-all-closed', () => app.quit())
}
