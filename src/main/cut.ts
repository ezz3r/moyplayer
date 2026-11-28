import { existsSync } from 'node:fs'
import { rename, rm } from 'node:fs/promises'
import { extname } from 'node:path'
import type { Section } from '../shared/section'
import { ffmpeg } from './media'

// The temporary file hides behind ".part", so ffmpeg has to be told the container.
const FORMATS: Record<string, string> = {
  '.mp4': 'mp4',
  '.m4v': 'mp4',
  '.mov': 'mov',
  '.mkv': 'matroska',
  '.webm': 'webm',
  '.flv': 'flv'
}

/**
 * Saves a part of a video as a new file next to it, without re-encoding. The cut at the start
 * falls on the keyframe before it. Never overwrites a file. Returns the new path.
 */
export async function trimVideo(path: string, { start, end }: Section): Promise<string> {
  const extension = extname(path)
  const stem = path.slice(0, -extension.length)
  let target = `${stem} (Ausschnitt)${extension}`
  for (let n = 2; existsSync(target); n++) target = `${stem} (Ausschnitt ${n})${extension}`
  // Not a video extension, so the library does not list the half-written file.
  const temp = `${target}.part`
  const input = ['-y', '-ss', String(start), '-to', String(end), '-i', path]
  const output = ['-map', '0:v', '-map', '0:a?', '-c', 'copy', '-avoid_negative_ts', 'make_zero']
  const format = FORMATS[extension.toLowerCase()]
  const result = await ffmpeg([...input, ...output, '-f', format, temp], 300_000)
  if (!result.ok) {
    await rm(temp, { force: true })
    throw new Error(result.log.trim().split('\n').at(-1))
  }
  await rename(temp, target)
  return target
}
