import { expect, test } from 'vitest'
import { formatDay, formatDuration, formatSize } from '../src/renderer/src/lib/format'
import {
  buildRows,
  filterClips,
  select,
  type Sort,
  isUnseen,
  columnsFor,
  randomPool,
  EVERYTHING
} from '../src/renderer/src/lib/view'
import { defaultTitle, gameName, listGames } from '../src/renderer/src/lib/games'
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

function ids(filter: { game?: string; favorites?: boolean; query?: string; sort?: Sort }) {
  const clips = [clip('a', 'CS-Win64-Shipping', 1), clip('b', '', 2)]
  const media = { a: { duration: 9, width: 0, height: 0, fps: 0 } }
  const metaOf = (id: string) => metas[id] ?? {}
  const all = { game: '', favorites: false, query: '', sort: 'newest' as Sort, metaOf, media }
  return filterClips(clips, { ...all, ...filter }).map((c) => c.id)
}

test('filters by game, favorites and search words', () => {
  expect(ids({})).toEqual(['b', 'a'])
  expect(ids({ game: 'CS' })).toEqual(['a'])
  expect(ids({ game: 'Ohne Ordner' })).toEqual(['b'])
  expect(ids({ favorites: true })).toEqual(['b'])
  expect(ids({ game: 'CS', favorites: true })).toEqual([])
  expect(ids({ query: 'clutch FUN' })).toEqual(['b'])
  expect(ids({ query: 'cs' })).toEqual(['a'])
})

test('derives game names and titles from folders', () => {
  expect(gameName('Backrooms-Win64-Shipping')).toBe('Backrooms')
  expect(gameName('Dungeons-WinGDK-Shipping')).toBe('Dungeons')
  expect(gameName('Counter-Strike 2')).toBe('Counter-Strike 2')
  const named = { ...clip('x', 'Valheim', 1), name: 'Valheim - Replay 1' }
  expect(defaultTitle(named)).toBe('Replay 1')
  expect(defaultTitle({ ...named, folder: 'Other' })).toBe('Valheim - Replay 1')
})

test('lists games with count and newest clip', () => {
  const games = listGames([clip('a', 'B', 1), clip('b', 'A', 2), clip('c', 'B', 3)])
  expect(games.map((g) => [g.name, g.count, g.latest.id])).toEqual([
    ['A', 1, 'b'],
    ['B', 2, 'c']
  ])
})

test('sorts', () => {
  expect(ids({ sort: 'oldest' })).toEqual(['a', 'b'])
  expect(ids({ sort: 'longest' })).toEqual(['a', 'b'])
  expect(ids({ sort: 'name' })).toEqual(['a', 'b'])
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

test('counts a clip as unseen until it was opened', () => {
  expect(isUnseen({})).toBe(true)
  expect(isUnseen({ favorite: true })).toBe(true)
  expect(isUnseen({ seen: true })).toBe(false)
  expect(isUnseen({ position: 12 })).toBe(false)
})

test('fits as many cards as there is room for, at least one', () => {
  expect(columnsFor(0, 260, 16)).toBe(1)
  expect(columnsFor(535, 260, 16)).toBe(1)
  expect(columnsFor(536, 260, 16)).toBe(2)
  expect(columnsFor(2000, 260, 16)).toBe(7)
})

test('picks the clips for the random mode', () => {
  const now = new Date(2026, 10, 28).getTime()
  const day = 86_400_000
  const clips = [
    clip('new', 'A', now - day),
    clip('month', 'B', now - 20 * day),
    clip('old', 'A', now - 90 * day)
  ]
  const meta: Record<string, ClipMeta> = { old: { favorite: true, seen: true } }
  const pick = (change: object) =>
    randomPool(clips, { ...EVERYTHING, ...change }, (id) => meta[id] ?? {}, now).map((c) => c.id)

  expect(pick({})).toEqual(['new', 'month', 'old'])
  expect(pick({ days: 7 })).toEqual(['new'])
  expect(pick({ days: 30 })).toEqual(['new', 'month'])
  expect(pick({ favorites: true })).toEqual(['old'])
  expect(pick({ unseen: true })).toEqual(['new', 'month'])
  expect(pick({ games: ['A'] })).toEqual(['new', 'old'])
  expect(pick({ games: ['A', 'B'], days: 30, unseen: true })).toEqual(['new', 'month'])
  expect(pick({ favorites: true, unseen: true })).toEqual([])
})
