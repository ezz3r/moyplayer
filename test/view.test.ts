import { expect, test } from 'vitest'
import { formatDay, formatDuration, formatSize } from '../src/renderer/src/lib/format'
import { buildRows, filterClips, select, type Sort } from '../src/renderer/src/lib/view'
import { cleanTags } from '../src/shared/tags'
import type { Clip, ClipMeta } from '../src/shared/types'

const clip = (id: string, folder: string, mtime: number): Clip => ({
  id,
  path: id,
  name: id,
  folder,
  size: 1,
  mtime
})

const metas: Record<string, ClipMeta> = {
  b: { title: 'Ace Clutch', favorite: true, tags: ['fun'] }
}

function ids(view: string, query = '', sort: Sort = 'newest'): string[] {
  const clips = [clip('a', 'CS', 1), clip('b', '', 2)]
  const media = { a: { duration: 9, width: 0, height: 0, fps: 0 } }
  const metaOf = (id: string) => metas[id] ?? {}
  return filterClips(clips, { view, query, sort, metaOf, media }).map((c) => c.id)
}

test('filters by view and search words', () => {
  expect(ids('all')).toEqual(['b', 'a'])
  expect(ids('folder:CS')).toEqual(['a'])
  expect(ids('favorites')).toEqual(['b'])
  expect(ids('tag:fun')).toEqual(['b'])
  expect(ids('all', 'clutch FUN')).toEqual(['b'])
  expect(ids('all', 'cs')).toEqual(['a'])
})

test('sorts', () => {
  expect(ids('all', '', 'oldest')).toEqual(['a', 'b'])
  expect(ids('all', '', 'longest')).toEqual(['a', 'b'])
  expect(ids('all', '', 'name')).toEqual(['a', 'b'])
})

test('selects single clips and ranges', () => {
  const order = ['a', 'b', 'c', 'd']
  expect(select([], order, 'b', undefined, false)).toEqual(['b'])
  expect(select(['b'], order, 'b', 'b', false)).toEqual([])
  expect(select(['d'], order, 'a', 'c', true)).toEqual(['d', 'a', 'b', 'c'])
})

test('cleans tags', () => {
  expect(cleanTags([' Ace ', 'ace', '', 'x'.repeat(50)])).toEqual(['Ace', 'x'.repeat(40)])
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
