import { existsSync } from 'node:fs'
import { mkdir, rename, rm, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import type { Section } from '../shared/section'
import type { Clip } from '../shared/types'
import { ffmpeg } from './media'

/** Bit rates (kbit/s), height and frame rate that fit the time into the size. */
export function encodeSettings(maxBytes: number, seconds: number) {
  // 5 % stay free for the container and an encoder that overshoots.
  const total = (maxBytes * 8 * 0.95) / seconds / 1000
  const audio = total > 1000 ? 128 : total > 400 ? 96 : 64
  const video = Math.floor(total - audio)
  if (video < 100) return null
  const height = video >= 5000 ? 1080 : video >= 1500 ? 720 : 480
  return { video, audio, height, fps: video >= 2500 ? 60 : 30 }
}

interface Options {
  /** Seconds of the whole clip. Not needed if there is a section. */
  duration: number
  section?: Section
  maxBytes: number
  dir: string
}

/**
 * A file of at most maxBytes with the clip or its section. An MP4 that already fits is returned
 * as it is, everything else is encoded to H.264 below `dir`. null if it is too long to fit.
 */
export async function compressClip(clip: Clip, options: Options): Promise<string | null> {
  const { duration, section, maxBytes, dir } = options
  const extension = extname(clip.path).toLowerCase()
  if (!section && extension === '.mp4' && clip.size <= maxBytes) return clip.path

  const end = section && duration ? Math.min(section.end, duration) : section?.end
  const seconds = section ? end! - section.start : duration
  if (!(seconds > 0)) throw new Error('unknown duration')

  const part = section ? `${section.start}-${section.end}` : 'all'
  const folder = join(dir, `${clip.id}-${clip.mtime}-${part}-${maxBytes}`)
  // The file keeps the name of the clip, which is what chats show.
  const target = join(folder, `${clip.name}.mp4`)
  if (existsSync(target)) return target
  await mkdir(folder, { recursive: true })
  const temp = join(folder, 'part.tmp.mp4')
  const input = section ? ['-ss', String(section.start), '-to', String(section.end)] : []

  let budget = maxBytes
  // Short or busy clips can overshoot, then it is encoded again with less.
  for (let attempt = 0; attempt < 3; attempt++) {
    const settings = encodeSettings(budget, seconds)
    if (!settings) break
    const { video, audio, height, fps } = settings
    const filter = `scale=-2:'trunc(min(${height},ih)/2)*2',fps='min(${fps},source_fps)'`
    const args = [
      ...['-y', ...input, '-i', clip.path, '-map', '0:v:0', '-map', '0:a:0?', '-vf', filter],
      ...['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p'],
      ...['-maxrate', `${video}k`, '-bufsize', `${video}k`],
      ...['-c:a', 'aac', '-b:a', `${audio}k`, '-ac', '2', '-movflags', '+faststart', temp]
    ]
    const result = await ffmpeg(args, 30 * 60_000)
    if (!result.ok) {
      await rm(folder, { recursive: true, force: true })
      throw new Error(result.log.trim().split('\n').at(-1))
    }
    const { size } = await stat(temp)
    if (size <= maxBytes) {
      await rename(temp, target)
      return target
    }
    budget *= (maxBytes / size) * 0.95
  }
  await rm(folder, { recursive: true, force: true })
  return null
}
