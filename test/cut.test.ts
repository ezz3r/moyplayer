import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { trimVideo } from '../src/main/cut'
import { ffmpeg, parseMediaInfo } from '../src/main/media'
import { isSection } from '../src/shared/section'

let dir: string
let source: string
const info = async (path: string) => parseMediaInfo((await ffmpeg(['-i', path])).log)

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'moy-cut-'))
  source = join(dir, 'Game - clip äö.mkv')
  const video = ['-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=30:duration=6']
  const audio = ['-f', 'lavfi', '-i', 'sine=duration=6']
  // A keyframe every second, so the cut is predictable.
  const encode = ['-c:v', 'libx264', '-g', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac']
  expect((await ffmpeg([...video, ...audio, ...encode, source])).ok).toBe(true)
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

test('saves a part as a new file and never overwrites', async () => {
  const original = readFileSync(source)
  const first = await trimVideo(source, { start: 2, end: 4 })
  const second = await trimVideo(source, { start: 2, end: 4 })

  expect(first).toBe(join(dir, 'Game - clip äö (Ausschnitt).mkv'))
  expect(second).toBe(join(dir, 'Game - clip äö (Ausschnitt 2).mkv'))
  // Two seconds, plus at most one keyframe interval in front.
  expect((await info(first)).duration).toBeGreaterThan(1.8)
  expect((await info(first)).duration).toBeLessThan(3.5)
  expect(readFileSync(source).equals(original)).toBe(true)
})

test('leaves no file behind when cutting fails', async () => {
  const before = readdirSync(dir)
  await expect(trimVideo(join(dir, 'gone.mp4'), { start: 0, end: 1 })).rejects.toThrow()
  expect(readdirSync(dir)).toEqual(before)
})

test('accepts only sensible sections', () => {
  expect(isSection({ start: 0, end: 1 })).toBe(true)
  for (const bad of [null, {}, { start: 2, end: 1 }, { start: -1, end: 1 }, { start: 0, end: '1' }])
    expect(isSection(bad)).toBe(false)
})
