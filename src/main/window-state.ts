import { app, screen, type BrowserWindow, type Rectangle } from 'electron'
import { join } from 'node:path'
import { JsonStore } from './store'
import { visibleOn } from './bounds'

interface WindowState {
  bounds?: Rectangle
  maximized?: boolean
}

/** Restores size and position of the last session and saves them on close. */
export function rememberWindow() {
  const store = new JsonStore<WindowState>(join(app.getPath('userData'), 'window.json'), {})
  const { bounds, maximized } = store.data
  const areas = screen.getAllDisplays().map((display) => display.workArea)
  return {
    // A window from a monitor that is gone opens centered with the default size.
    bounds: bounds && visibleOn(bounds, areas) ? bounds : { width: 1280, height: 800 },
    track(win: BrowserWindow): void {
      if (maximized) win.maximize()
      win.on('close', () => {
        store.data = { bounds: win.getNormalBounds(), maximized: win.isMaximized() }
        store.save()
      })
    }
  }
}
