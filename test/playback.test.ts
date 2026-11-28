import { expect, test } from 'vitest'
import { mergeMeta } from '../src/main/meta'
import { moveTrim, resumePosition, shuffle, stepSpeed } from '../src/renderer/src/lib/playback'

test('resumes only in the middle of a clip', () => {
  expect(resumePosition(10, 30)).toBe(10)
  expect(resumePosition(2, 30)).toBe(0)
  expect(resumePosition(29, 30)).toBe(0)
})

test('steps through speeds and stops at the ends', () => {
  expect(stepSpeed(1, 1)).toBe(1.25)
  expect(stepSpeed(0.25, -1)).toBe(0.25)
  expect(stepSpeed(2, 1)).toBe(2)
})

test('merges meta patches and drops invalid values', () => {
  expect(mergeMeta({}, { position: 12, evil: true })).toEqual({ position: 12 })
  expect(mergeMeta({ position: 12 }, { position: 0 })).toEqual({})
  expect(mergeMeta({ position: 12 }, { position: 'x' })).toEqual({ position: 12 })
  expect(mergeMeta({ position: 12 }, null)).toEqual({ position: 12 })
})

test('merges title, favorite and tags', () => {
  const meta = mergeMeta({}, { title: ' Ace ', favorite: true, tags: ['a', 5, 'A'] })
  expect(meta).toEqual({ title: 'Ace', favorite: true, tags: ['a'] })
  expect(mergeMeta(meta, { title: '', favorite: false, tags: [] })).toEqual({})
})

test('moves the ends of a section without letting them cross', () => {
  const section = { start: 5, end: 10 }
  expect(moveTrim(section, 'start', 7, 30)).toEqual({ start: 7, end: 10 })
  expect(moveTrim(section, 'start', 12, 30)).toEqual({ start: 12, end: 30 })
  expect(moveTrim(section, 'end', 8, 30)).toEqual({ start: 5, end: 8 })
  expect(moveTrim(section, 'end', 3, 30)).toEqual({ start: 0, end: 3 })
})

test('shuffles into a new order without losing or repeating anything', () => {
  const ids = ['a', 'b', 'c', 'd']
  expect(shuffle(ids, () => 0)).toEqual(['b', 'c', 'd', 'a'])
  expect(shuffle(ids).sort()).toEqual(ids)
  expect(ids).toEqual(['a', 'b', 'c', 'd'])
  expect(shuffle([])).toEqual([])
})

test('stores the seen mark', () => {
  expect(mergeMeta({}, { seen: true })).toEqual({ seen: true })
  expect(mergeMeta({ seen: true }, { position: 5 })).toEqual({ seen: true, position: 5 })
  expect(mergeMeta({ seen: true }, { seen: 'no' })).toEqual({ seen: true })
})
