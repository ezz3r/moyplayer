import { clipboard, ipcMain, nativeImage, shell } from 'electron'
import { execFile } from 'node:child_process'
import { basename, extname } from 'node:path'
import { isSection } from '../shared/section'
import type { Clip, ExportResult } from '../shared/types'
import { isExportLimit } from '../shared/limit'
import { compressClip } from './compress'
import { trimVideo } from './cut'
import type { MediaService } from './media'
import { Queue } from './queue'

/** Puts the files on the clipboard (their paths as text outside Windows). */
function copyToClipboard(files: string): boolean | Promise<boolean> {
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
}

/** File operations on clips: recycle bin, clipboard, trimming, Explorer and drag and drop. */
export function registerFileActions(
  find: (id: unknown) => Clip | undefined,
  media: MediaService,
  refresh: () => Promise<void>,
  cleared: Promise<void>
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

  // One cut at a time, so two never pick the same new file name.
  const cuts = new Queue(1)
  ipcMain.handle('clip:trim', async (_event, id: unknown, section: unknown) => {
    const clip = find(id)
    if (!clip || !isSection(section)) return null
    try {
      const key = `${clip.id} ${section.start} ${section.end}`
      const path = await cuts.add(key, () => trimVideo(clip.path, section))
      await refresh()
      return basename(path, extname(path))
    } catch (error) {
      console.warn(`Trim failed for ${clip.path}: ${(error as Error).message}`)
      return null
    }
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

  ipcMain.handle('clips:copy-files', (_event, ids: unknown) => copyToClipboard(paths(ids)))

  // One encoder at a time, it already uses all processor cores.
  const exports = new Queue(1)
  ipcMain.handle(
    'clip:export',
    async (_event, id: unknown, maxMb: unknown, section: unknown): Promise<ExportResult> => {
      const clip = find(id)
      if (!clip || !isExportLimit(maxMb)) return 'failed'
      if (section !== undefined && !isSection(section)) return 'failed'
      try {
        await cleared
        // A section brings its own length, so an unreadable duration only matters without one.
        const info = await media.request(clip, true).catch(() => undefined)
        const options = {
          duration: info?.duration ?? 0,
          section,
          maxBytes: maxMb * 1024 ** 2,
          dir: media.exportDir()
        }
        const key = `${clip.id} ${maxMb} ${section?.start} ${section?.end}`
        const file = await exports.add(key, () => compressClip(clip, options))
        if (!file) return 'too-long'
        return (await copyToClipboard(file)) ? 'copied' : 'failed'
      } catch (error) {
        console.warn(`Export failed for ${clip.path}: ${(error as Error).message}`)
        return 'failed'
      }
    }
  )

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
