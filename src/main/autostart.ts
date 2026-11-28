import { app, ipcMain } from 'electron'

/** Tells a start by Windows apart from a start by the user. */
export const AUTOSTART_FLAG = '--autostart'

export function registerAutostart(): void {
  const available = app.isPackaged && process.platform !== 'linux'
  // The portable exe unpacks itself to a temp folder; autostart must point to the exe itself.
  const path = process.env.PORTABLE_EXECUTABLE_FILE ?? process.execPath
  const args = [AUTOSTART_FLAG]

  ipcMain.handle('autostart:get', () => {
    if (!available) return null
    // Entries created by earlier versions have no argument.
    return (
      app.getLoginItemSettings({ path, args }).openAtLogin ||
      app.getLoginItemSettings({ path }).openAtLogin
    )
  })
  ipcMain.handle('autostart:set', (_event, enabled: unknown) => {
    if (available) app.setLoginItemSettings({ openAtLogin: enabled === true, path, args })
  })
}
