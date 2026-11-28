import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { compressClip, encodeSettings } from '../src/main/compress'
import { ffmpeg, parseMediaInfo } from '../src/main/media'
import { isExportLimit } from '../src/shared/limit'
import type { Clip } from '../src/shared/types'

const MB = 1024 ** 2
let dir: string
let clip: Clip

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'moy-export-'))
  const path = join(dir, 'noisy clip.mp4')
  // Noise compresses badly, so the size limit really has to work. Odd height on purpose.
  const video = 'testsrc2=size=1280x721:rate=60:duration=4,noise=alls=60:allf=t'
  const args = ['-f', 'lavfi', '-i', video, '-f', 'lavfi', '-i', 'sine=duration=4']
  const encode = ['-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv444p', '-c:a', 'aac']
  expect((await ffmpeg([...args, ...encode, path])).ok).toBe(true)
  const { size } = statSync(path)
  clip = { id: 'a', path, name: 'noisy clip', folder: '', size, mtime: 1 }
}, 60_000)
afterAll(() => rmSync(dir, { recursive: true, force: true }))

test('stays below the limit, for the whole clip and for a section', async () => {
  expect(clip.size).toBeGreaterThan(2 * MB)
  for (const section of [undefined, { start: 1, end: 3 }]) {
    const options = { duration: 4, section, maxBytes: MB, dir: join(dir, 'export') }
    const file = (await compressClip(clip, options))!
    expect(basename(file)).toBe('noisy clip.mp4')
    expect(statSync(file).size).toBeLessThanOrEqual(MB)
    const info = parseMediaInfo((await ffmpeg(['-i', file])).log)
    expect(info.duration).toBeCloseTo(section ? 2 : 4, 0)
    expect(info.height).toBeLessThanOrEqual(720)
  }
}, 120_000)

test('takes an MP4 that already fits as it is', async () => {
  const options = { duration: 4, maxBytes: clip.size, dir }
  expect(await compressClip(clip, options)).toBe(clip.path)
})

test('reports clips that are too long for the limit', async () => {
  const options = { duration: 3600, maxBytes: MB, dir }
  expect(await compressClip(clip, options)).toBeNull()
})

test('picks smaller pictures for smaller budgets', () => {
  expect(encodeSettings(20 * MB, 20)).toMatchObject({ height: 1080, fps: 60 })
  expect(encodeSettings(20 * MB, 60)).toMatchObject({ height: 720, fps: 60 })
  expect(encodeSettings(20 * MB, 300)).toMatchObject({ height: 480, fps: 30 })
  expect(encodeSettings(20 * MB, 3600)).toBeNull()
})

test('accepts only sensible limits', () => {
  expect([1, 20, 2000].every(isExportLimit)).toBe(true)
  expect([0, 1.5, 2001, NaN, '20', undefined].some(isExportLimit)).toBe(false)
})
