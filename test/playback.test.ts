import { expect, test } from 'vitest'
import { mergeMeta } from '../src/main/meta'
import { resumePosition, stepSpeed } from '../src/renderer/src/lib/playback'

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
