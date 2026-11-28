import { app, BrowserWindow, Menu, nativeTheme } from 'electron'
import { release } from 'node:os'
import { join } from 'node:path'
import { registerAutostart } from './autostart'
import { startLibrary } from './ipc'
import { supportsMica } from './material'
import { registerClipScheme } from './protocol'
import { rememberWindow } from './window-state'

let win: BrowserWindow | undefined

function createWindow(): void {
  const state = rememberWindow()
  const mica = supportsMica(process.platform, release())
  win = new BrowserWindow({
    ...state.bounds,
    minWidth: 900,
    minHeight: 560,
    backgroundColor: mica ? '#00000000' : '#1e1e1e',
    backgroundMaterial: mica ? 'mica' : 'none',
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

  const query: Record<string, string> = mica ? { mica: '1' } : {}
  const dev = process.env.ELECTRON_RENDERER_URL
  if (dev) win.loadURL(`${dev}?${new URLSearchParams(query)}`)
  else win.loadFile(join(__dirname, '../renderer/index.html'), { query })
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
    // The app is always dark, so system surfaces (window material, dialogs) have to match.
    nativeTheme.themeSource = 'dark'
    registerAutostart()
    startLibrary(() => win)
    createWindow()
  })
  app.on('window-all-closed', () => app.quit())
}
