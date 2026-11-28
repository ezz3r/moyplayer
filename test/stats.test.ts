import { expect, test } from 'vitest'
import { formatTotal } from '../src/renderer/src/lib/format'
import { summarize, weekStart, WEEKS } from '../src/renderer/src/lib/stats'
import type { Clip } from '../src/shared/types'

const clip = (id: string, mtime: number): Clip => ({
  id,
  path: id,
  name: id,
  folder: 'Game',
  size: 10,
  mtime
})

test('a week starts on Monday at midnight', () => {
  const monday = new Date(2026, 10, 23).getTime()
  expect(weekStart(new Date(2026, 10, 23, 0, 0).getTime())).toBe(monday)
  expect(weekStart(new Date(2026, 10, 29, 23, 59).getTime())).toBe(monday)
  expect(weekStart(new Date(2026, 10, 29).getTime(), 1)).toBe(new Date(2026, 10, 16).getTime())
})

test('summarizes totals and clips per week, also across the daylight saving change', () => {
  const now = new Date(2026, 10, 28, 12).getTime()
  const clips = [
    clip('now', now),
    clip('lastSunday', new Date(2026, 10, 22, 23).getTime()),
    clip('october', new Date(2026, 9, 25, 3, 30).getTime()),
    clip('old', new Date(2025, 0, 1).getTime())
  ]
  const media = { now: { duration: 30, width: 0, height: 0, fps: 0 } }
  const summary = summarize(clips, media, now)

  expect(summary).toMatchObject({ clips: 4, bytes: 40, seconds: 30, measured: 1 })
  expect(summary.weeks).toHaveLength(WEEKS)
  expect(summary.weeks.map((w) => w.count)).toEqual([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1])
  expect(summary.games).toHaveLength(1)
})

test('formats long spans', () => {
  expect(formatTotal(42)).toBe('42 Sek.')
  expect(formatTotal(600)).toBe('10 Min.')
  expect(formatTotal(11_520)).toBe('3 Std. 12 Min.')
})
