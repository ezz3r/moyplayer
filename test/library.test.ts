import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { scanFolders, watchFolders } from '../src/main/library'
import { JsonStore } from '../src/main/store'

let dir: string
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), 'moy-'))))
afterEach(() => rmSync(dir, { recursive: true, force: true }))

test('scan finds videos recursively and derives the game folder', async () => {
  mkdirSync(join(dir, 'Valorant', 'ranked'), { recursive: true })
  writeFileSync(join(dir, 'root.mp4'), 'x')
  writeFileSync(join(dir, 'Valorant', 'ranked', 'ace.MKV'), 'x')
  writeFileSync(join(dir, 'notes.txt'), 'x')

  const { clips, missing } = await scanFolders([dir, dir, join(dir, 'nope')])

  expect(clips.map((c) => [c.name, c.folder]).sort()).toEqual([
    ['ace', 'Valorant'],
    ['root', '']
  ])
  expect(missing).toEqual([join(dir, 'nope')])
})

test('watcher reports new files', async () => {
  let stop = (): void => {}
  await new Promise<void>((resolve) => {
    let calls = 0
    // The first call comes from attaching the watcher, the second from the new file.
    stop = watchFolders([dir], () => {
      if (++calls === 1) writeFileSync(join(dir, 'new.mp4'), 'x')
      else resolve()
    })
  })
  stop()
})

test('store persists data and backs up a corrupt file', () => {
  const file = join(dir, 'data.json')
  const store = new JsonStore(file, { count: 0 })
  store.data.count = 3
  store.save()
  expect(new JsonStore(file, { count: 0 }).data.count).toBe(3)

  writeFileSync(file, '{broken')
  expect(new JsonStore(file, { count: 0 }).data.count).toBe(0)
  expect(existsSync(file)).toBe(false)
  expect(readdirSync(dir).some((f) => f.endsWith('.bak'))).toBe(true)
})
