import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import ffmpegStatic from 'ffmpeg-static'
import type { Clip, MediaInfo } from '../shared/types'
import { Queue } from './queue'

// Binaries cannot run from inside the asar archive of the packaged app.
const ffmpegPath = ffmpegStatic!.replace('app.asar', 'app.asar.unpacked')

export function ffmpeg(args: string[], timeout = 30_000): Promise<{ ok: boolean; log: string }> {
  return new Promise((resolve) => {
    execFile(
      ffmpegPath,
      ['-hide_banner', '-nostdin', ...args],
      { timeout, maxBuffer: 8 * 1024 * 1024, windowsHide: true },
      (error, _stdout, stderr) => resolve({ ok: !error, log: stderr || error?.message || '' })
    )
  })
}

/** Reads duration and video stream data from the log ffmpeg prints for an input file. */
export function parseMediaInfo(log: string): MediaInfo {
  const input = log.split(/^Output #/m)[0]
  const time = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(input)
  const video = /Stream #.*Video: .*?, (\d{2,5})x(\d{2,5})/.exec(input)
  const fps = /Stream #.*Video: .*?([\d.]+) fps/.exec(input)
  return {
    duration: time ? Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3]) : 0,
    width: video ? Number(video[1]) : 0,
    height: video ? Number(video[2]) : 0,
    fps: fps ? Number(fps[1]) : 0
  }
}

/** Creates and caches poster image and media info per clip version. */
export class MediaService {
  private queue = new Queue(2)
  private remuxQueue = new Queue(1)
  private cache = new Map<string, MediaInfo>()
  private failed = new Set<string>()
  private generation = 0

  constructor(private dir: string) {}

  // shortcut: cache files of deleted clips stay (about 30 kB each), prune them if the folder grows.
  private key = (clip: Clip): string => `${clip.id}-${clip.mtime}-${clip.size}`

  posterPath = (clip: Clip): string => join(this.dir, `${this.key(clip)}.jpg`)

  remuxPath = (clip: Clip): string => join(this.dir, 'remux', `${this.key(clip)}.mp4`)

  /** Copies the streams into an MP4 container without re-encoding. */
  remux(clip: Clip): Promise<void> {
    const target = this.remuxPath(clip)
    return this.remuxQueue.add(target, async () => {
      if (existsSync(target)) return
      await mkdir(join(this.dir, 'remux'), { recursive: true })
      const temp = `${target}.tmp.mp4`
      const args = ['-y', '-i', clip.path, '-map', '0:v:0', '-map', '0:a:0?', '-c', 'copy']
      const result = await ffmpeg([...args, '-movflags', '+faststart', temp], 300_000)
      if (!result.ok) {
        await rm(temp, { force: true })
        throw new Error(result.log.trim().split('\n').at(-1))
      }
      await rename(temp, target)
    })
  }

  /** Where "Export to clipboard" puts its files. */
  exportDir = (): string => join(this.dir, 'export')

  /** Remuxed and exported copies are big, so they only live until the next start. */
  async clearTemporary(): Promise<void> {
    for (const name of ['remux', 'export']) {
      await rm(join(this.dir, name), { recursive: true, force: true })
    }
  }

  /** Bytes used by all cached files. */
  async size(): Promise<number> {
    const entries = await readdir(this.dir, { recursive: true, withFileTypes: true }).catch(
      () => []
    )
    const sizes = await Promise.all(
      entries
        .filter((entry) => entry.isFile())
        .map((entry) =>
          stat(join(entry.parentPath, entry.name)).then(
            (info) => info.size,
            () => 0
          )
        )
    )
    return sizes.reduce((sum, size) => sum + size, 0)
  }

  /** Deletes all cached files, so posters and info get created again. */
  async clear(): Promise<void> {
    this.generation++
    this.cache.clear()
    this.failed.clear()
    await rm(this.dir, { recursive: true, force: true, maxRetries: 3 })
  }

  request(clip: Clip, urgent = false): Promise<MediaInfo> {
    const key = this.key(clip)
    const cached = this.cache.get(key)
    if (cached) return Promise.resolve(cached)
    if (this.failed.has(key)) return Promise.reject(new Error('unreadable video'))
    return this.queue.add(key, () => this.load(clip, key), urgent)
  }

  private async load(clip: Clip, key: string): Promise<MediaInfo> {
    const generation = this.generation
    const infoPath = join(this.dir, `${key}.json`)
    const poster = this.posterPath(clip)
    if (existsSync(poster)) {
      try {
        const info = JSON.parse(await readFile(infoPath, 'utf8')) as MediaInfo
        this.cache.set(key, info)
        return info
      } catch {
        // Missing or broken info file: generate again.
      }
    }
    // OBS may still be writing a file that was changed moments ago.
    const age = Date.now() - clip.mtime
    if (age >= 0 && age < 3000) await sleep(3000 - age)

    await mkdir(this.dir, { recursive: true })
    const temp = `${poster}.tmp.jpg`
    let log = ''
    // Second attempt at 0 s for clips shorter than one second.
    for (const seek of ['1', '0']) {
      const args = ['-y', '-ss', seek, '-i', clip.path, '-frames:v', '1']
      const result = await ffmpeg([...args, '-vf', 'scale=480:-2', '-q:v', '4', temp])
      log = result.log
      if (result.ok && existsSync(temp)) {
        const info = parseMediaInfo(log)
        await writeFile(infoPath, JSON.stringify(info))
        await rename(temp, poster)
        this.cache.set(key, info)
        return info
      }
    }
    await rm(temp, { force: true })
    // A job the cache was cleared under fails for that reason only and may be retried.
    if (generation === this.generation) this.failed.add(key)
    throw new Error(log.trim().split('\n').at(-1) || 'ffmpeg failed')
  }
}
