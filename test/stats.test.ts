import { expect, test } from 'vitest'
import { formatTotal } from '../src/renderer/src/lib/format'
import {
  activity,
  bestDay,
  daysBetween,
  habits,
  oldClips,
  records,
  streaks,
  summarize,
  weekStart,
  WEEKS
} from '../src/renderer/src/lib/stats'
import { listGames } from '../src/renderer/src/lib/games'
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

const at = (month: number, day: number, hour = 12) => new Date(2026, month, day, hour).getTime()
const now = at(10, 28)

test('counts days across the daylight saving change', () => {
  expect(daysBetween(at(9, 24, 23), at(9, 26, 1))).toBe(2)
  const days = activity([clip('a', at(9, 25, 3)), clip('b', at(10, 28, 1))], now, 6)
  // Monday 19 October until Saturday 28 November.
  expect(days).toHaveLength(41)
  expect(new Set(days.map((d) => d.start)).size).toBe(41)
  expect(days.filter((d) => d.count).map((d) => new Date(d.start).getDate())).toEqual([25, 28])
})

test('finds the best day and runs of days', () => {
  const clips = [
    ...[1, 2, 3, 4].map((day) => clip(`old${day}`, at(9, day))),
    clip('a', at(10, 26)),
    clip('b', at(10, 27, 8)),
    clip('c', at(10, 27, 22))
  ]
  expect(bestDay(clips)).toEqual({ start: new Date(2026, 10, 27).getTime(), count: 2 })
  // Nothing today yet, so the run up to yesterday still counts.
  expect(streaks(clips, now)).toEqual({ longest: 4, current: 2 })
  expect(streaks(clips, at(10, 29))).toEqual({ longest: 4, current: 0 })
  expect(streaks([], now)).toEqual({ longest: 0, current: 0 })
  expect(bestDay([])).toBeUndefined()
})

test('sorts clips by hour and weekday', () => {
  const { hours, weekdays } = habits([clip('mon', at(10, 23, 20)), clip('sun', at(10, 22, 20))])
  expect(hours[20]).toBe(2)
  expect(weekdays).toEqual([1, 0, 0, 0, 0, 0, 1])
})

test('finds records, old clips and the space per game', () => {
  const clips = [
    { ...clip('long', at(10, 27)), size: 1 },
    { ...clip('big', at(8, 1)), size: 99 }
  ]
  const media = { long: { duration: 60, width: 0, height: 0, fps: 0 } }
  expect(records(clips, media)).toMatchObject({ longest: { id: 'long' }, largest: { id: 'big' } })
  expect(records(clips, {}).longest).toBeUndefined()
  expect(oldClips(clips, now).map((c) => c.id)).toEqual(['big'])
  expect(listGames(clips)[0]).toMatchObject({ count: 2, bytes: 100 })
})
