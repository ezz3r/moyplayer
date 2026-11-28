import { app, ipcMain, Menu, nativeImage, Tray, type BrowserWindow } from 'electron'
import { join } from 'node:path'
import icon from '../../build/icon.png?asset'
import { JsonStore } from './store'

/** Keeps the app running in the notification area after its window is closed, if enabled. */
export function setupBackground(show: () => void) {
  const store = new JsonStore(join(app.getPath('userData'), 'background.json'), { enabled: false })
  let tray: Tray | undefined
  let quitting = false

  function apply(): void {
    if (store.data.enabled === true && !tray) {
      tray = new Tray(nativeImage.createFromPath(icon).resize({ width: 32, height: 32 }))
      tray.setToolTip('moyplayer')
      tray.setContextMenu(
        Menu.buildFromTemplate([
          { label: 'moyplayer öffnen', click: show },
          { type: 'separator' },
          { label: 'Beenden', click: () => app.quit() }
        ])
      )
      tray.on('click', show)
    } else if (store.data.enabled !== true && tray) {
      tray.destroy()
      tray = undefined
    }
  }

  apply()
  app.on('before-quit', () => (quitting = true))
  ipcMain.handle('background:get', () => store.data.enabled === true)
  ipcMain.handle('background:set', (_event, enabled: unknown) => {
    store.data.enabled = enabled === true
    store.save()
    apply()
  })

  return {
    active: (): boolean => !!tray,
    track(win: BrowserWindow): void {
      // Never hold up a Windows shutdown or sign out.
      win.on('query-session-end', () => (quitting = true))
      win.on('close', (event) => {
        if (!tray || quitting) return
        event.preventDefault()
        win.webContents.send('window:hidden')
        win.hide()
      })
    }
  }
}
