import { existsSync, mkdtempSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { ffmpeg, MediaService } from '../src/main/media'
import { Queue } from '../src/main/queue'
import { parseRange } from '../src/main/range'
import type { Clip } from '../src/shared/types'

let dir: string
beforeAll(() => (dir = mkdtempSync(join(tmpdir(), 'moy-'))))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function clip(path: string): Clip {
  const old = new Date(Date.now() - 60_000)
  utimesSync(path, old, old)
  const { size, mtimeMs } = statSync(path)
  return { id: 'a', path, name: 'a', folder: '', size, mtime: Math.round(mtimeMs) }
}

test('creates poster and info, also for clips shorter than a second', async () => {
  const path = join(dir, 'short clip.mp4')
  const source = 'testsrc=size=640x360:rate=60:duration=0.5'
  expect((await ffmpeg(['-f', 'lavfi', '-i', source, '-pix_fmt', 'yuv420p', path])).ok).toBe(true)

  const service = new MediaService(join(dir, 'cache'))
  const target = clip(path)
  const info = await service.request(target)

  expect(info).toEqual({ duration: 0.5, width: 640, height: 360, fps: 60 })
  expect(existsSync(service.posterPath(target))).toBe(true)
  expect(await new MediaService(join(dir, 'cache')).request(target)).toEqual(info)
})

test('rejects broken files', async () => {
  const path = join(dir, 'broken.mp4')
  writeFileSync(path, 'not a video')
  await expect(new MediaService(join(dir, 'cache')).request(clip(path))).rejects.toThrow()
})

test('queue limits concurrency, shares keys and prefers urgent tasks', async () => {
  const queue = new Queue(1)
  const order: string[] = []
  const add = (key: string, urgent = false) =>
    queue.add(key, async () => void order.push(key), urgent)
  const all = [add('a'), add('b'), add('c'), add('c', true), add('d', true)]
  await Promise.all(all)
  expect(order).toEqual(['a', 'd', 'c', 'b'])
})

test('parses byte ranges', () => {
  expect(parseRange(null, 100)).toBeNull()
  expect(parseRange('bytes=0-', 100)).toEqual({ start: 0, end: 99 })
  expect(parseRange('bytes=10-500', 100)).toEqual({ start: 10, end: 99 })
  expect(parseRange('bytes=-10', 100)).toEqual({ start: 90, end: 99 })
  expect(parseRange('bytes=100-', 100)).toBe('invalid')
  expect(parseRange('bytes=-', 100)).toBe('invalid')
})
