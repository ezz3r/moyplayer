import { app, ipcMain } from 'electron'

export function registerAutostart(): void {
  const available = app.isPackaged && process.platform !== 'linux'
  // The portable exe unpacks itself to a temp folder; autostart must point to the exe itself.
  const path = process.env.PORTABLE_EXECUTABLE_FILE ?? process.execPath

  ipcMain.handle('autostart:get', () =>
    available ? app.getLoginItemSettings({ path }).openAtLogin : null
  )
  ipcMain.handle('autostart:set', (_event, enabled: unknown) => {
    if (available) app.setLoginItemSettings({ openAtLogin: enabled === true, path })
  })
}
