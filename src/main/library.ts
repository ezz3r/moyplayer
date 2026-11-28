import { createHash } from 'node:crypto'
import { existsSync, watch, type FSWatcher } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { extname, join, basename, relative, sep } from 'node:path'
import type { Clip } from '../shared/types'

const VIDEO = /\.(mp4|m4v|mkv|mov|webm|flv)$/i

export const clipId = (path: string): string =>
  createHash('sha1').update(path).digest('hex').slice(0, 20)

export async function scanFolders(roots: string[]): Promise<{ clips: Clip[]; missing: string[] }> {
  const clips = new Map<string, Clip>()
  const missing: string[] = []

  async function walk(root: string, dir: string): Promise<void> {
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      if (dir === root) missing.push(root)
      return
    }
    for (const entry of entries) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) await walk(root, path)
      else if (entry.isFile() && VIDEO.test(entry.name)) {
        try {
          const info = await stat(path)
          const id = clipId(path)
          clips.set(id, {
            id,
            path,
            name: basename(entry.name, extname(entry.name)),
            folder: relative(root, dir).split(sep)[0],
            size: info.size,
            mtime: Math.round(info.mtimeMs)
          })
        } catch {
          // Deleted between listing and stat.
        }
      }
    }
  }

  for (const root of roots) await walk(root, root)
  return { clips: [...clips.values()].sort((a, b) => b.mtime - a.mtime), missing }
}

/** Calls onChange (at most once per second) whenever something below the roots changes. */
export function watchFolders(roots: string[], onChange: () => void): () => void {
  const watchers = new Map<string, FSWatcher>()
  let timer: NodeJS.Timeout | undefined

  const schedule = (): void => {
    timer ??= setTimeout(() => {
      timer = undefined
      onChange()
    }, 1000)
  }

  const drop = (root: string): void => {
    watchers.get(root)?.close()
    watchers.delete(root)
    schedule()
  }

  // Attaches watchers to folders that (re)appear and drops those of removed folders.
  const sync = (): void => {
    for (const root of roots) {
      const exists = existsSync(root)
      if (exists && !watchers.has(root)) {
        try {
          const watcher = watch(root, { recursive: true }, schedule)
          watcher.on('error', () => drop(root))
          watchers.set(root, watcher)
          schedule()
        } catch {
          // Retried on the next interval.
        }
      } else if (!exists && watchers.has(root)) drop(root)
    }
  }

  sync()
  const poll = setInterval(sync, 5000)

  return () => {
    clearInterval(poll)
    clearTimeout(timer)
    for (const watcher of watchers.values()) watcher.close()
  }
}
