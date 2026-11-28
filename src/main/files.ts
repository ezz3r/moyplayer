import { clipboard, ipcMain, nativeImage, shell } from 'electron'
import { execFile } from 'node:child_process'
import type { Clip } from '../shared/types'
import type { MediaService } from './media'

/** File operations on clips: recycle bin, clipboard, Explorer and drag and drop. */
export function registerFileActions(
  find: (id: unknown) => Clip | undefined,
  media: MediaService,
  refresh: () => Promise<void>
): void {
  const findAll = (ids: unknown): Clip[] =>
    Array.isArray(ids) ? ids.map(find).filter((clip) => clip !== undefined) : []

  ipcMain.handle('clips:trash', async (_event, ids: unknown) => {
    const failed: string[] = []
    // Only ever the recycle bin: if that fails, the file stays where it is.
    for (const clip of findAll(ids)) {
      try {
        await shell.trashItem(clip.path)
      } catch (error) {
        console.warn(`Could not trash ${clip.path}: ${(error as Error).message}`)
        failed.push(clip.name)
      }
    }
    await refresh()
    return failed
  })

  ipcMain.handle('clip:show', (_event, id: unknown) => {
    const clip = find(id)
    if (clip) shell.showItemInFolder(clip.path)
  })

  const paths = (ids: unknown): string =>
    findAll(ids)
      .map((clip) => clip.path)
      .join('\n')

  ipcMain.handle('clips:copy-paths', (_event, ids: unknown) => clipboard.writeText(paths(ids)))

  ipcMain.handle('clips:copy-files', (_event, ids: unknown) => {
    const files = paths(ids)
    if (!files) return false
    if (process.platform !== 'win32') {
      clipboard.writeText(files)
      return true
    }
    // Electron cannot put files on the clipboard. The paths go through an environment
    // variable, so no file name is ever interpreted as PowerShell code.
    const command = 'Set-Clipboard -LiteralPath ($env:MOY_FILES -split [char]10)'
    return new Promise<boolean>((resolve) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', command],
        { env: { ...process.env, MOY_FILES: files }, windowsHide: true, timeout: 15_000 },
        (error) => resolve(!error)
      )
    })
  })

  ipcMain.on('clips:drag', (event, ids: unknown) => {
    const clips = findAll(ids)
    if (!clips.length) return
    let icon = nativeImage.createFromPath(media.posterPath(clips[0]))
    icon = icon.isEmpty()
      ? nativeImage.createFromBitmap(Buffer.alloc(32 * 32 * 4, 255), { width: 32, height: 32 })
      : icon.resize({ width: 160 })
    const files = clips.map((clip) => clip.path)
    event.sender.startDrag({ file: files[0], files, icon })
  })
}
