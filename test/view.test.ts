import { expect, test } from 'vitest'
import { formatDay, formatDuration, formatSize } from '../src/renderer/src/lib/format'
import { buildRows, filterClips } from '../src/renderer/src/lib/view'
import type { Clip } from '../src/shared/types'

const clip = (id: string, folder: string, mtime: number): Clip => ({
  id,
  path: id,
  name: id,
  folder,
  size: 1,
  mtime
})

test('filters by folder', () => {
  const clips = [clip('a', 'CS', 1), clip('b', '', 2)]
  expect(filterClips(clips, 'all')).toHaveLength(2)
  expect(filterClips(clips, 'folder:CS').map((c) => c.id)).toEqual(['a'])
})

test('builds rows with one header per day', () => {
  const noon = new Date(2026, 0, 10, 12).getTime()
  const clips = [clip('a', '', noon), clip('b', '', noon), clip('c', '', noon - 86_400_000)]
  expect(buildRows(clips, 4, true).map((r) => r.type)).toEqual([
    'header',
    'clips',
    'header',
    'clips'
  ])
  expect(buildRows(clips, 2, false)).toHaveLength(2)
})

test('formats values', () => {
  expect(formatDuration(5.9)).toBe('0:05')
  expect(formatDuration(3725)).toBe('1:02:05')
  expect(formatSize(5 * 1024 ** 2)).toBe('5,0 MB')
  expect(formatSize(1536 * 1024 ** 2)).toBe('1,5 GB')
  const now = new Date(2026, 2, 1, 12).getTime()
  expect(formatDay(new Date(2026, 1, 28, 23).getTime(), now)).toBe('Gestern')
})
