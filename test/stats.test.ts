import { expect, test } from 'vitest'
import { formatAgo, formatTotal, greeting } from '../src/renderer/src/lib/format'
import {
  activity,
  daysBetween,
  habits,
  oldClips,
  summarize,
  weekReport,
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

test('sorts clips by hour and weekday', () => {
  const { hours, weekdays } = habits([clip('mon', at(10, 23, 20)), clip('sun', at(10, 22, 20))])
  expect(hours[20]).toBe(2)
  expect(weekdays).toEqual([1, 0, 0, 0, 0, 0, 1])
})

test('finds old clips and the space per game', () => {
  const clips = [
    { ...clip('new', at(10, 27)), size: 1 },
    { ...clip('big', at(8, 1)), size: 99 }
  ]
  expect(oldClips(clips, now).map((c) => c.id)).toEqual(['big'])
  expect(listGames(clips)[0]).toMatchObject({ count: 2, bytes: 100 })
})

test('compares this week with the whole week before', () => {
  const clips = [
    clip('monday', at(10, 23, 0)),
    clip('today', at(10, 28)),
    { ...clip('lastSunday', at(10, 22, 23)), folder: 'Other' },
    clip('twoWeeksAgo', at(10, 15))
  ]
  const media = { today: { duration: 30, width: 0, height: 0, fps: 0 } }
  const report = weekReport(clips, media, now)
  expect(report.current).toEqual({ count: 2, seconds: 30, bytes: 20, game: 'Game' })
  expect(report.previous).toEqual({ count: 1, seconds: 0, bytes: 10, game: 'Other' })
  expect(weekReport([], {}, now).current.game).toBeUndefined()
})

test('says how long ago and greets by time of day', () => {
  expect(formatAgo(now - 20_000, now)).toBe('gerade eben')
  expect(formatAgo(now + 5000, now)).toBe('gerade eben')
  expect(formatAgo(now - 12 * 60_000, now)).toBe('vor 12 Minuten')
  expect(formatAgo(now - 3_600_000, now)).toBe('vor 1 Stunde')
  expect(formatAgo(now - 3 * 86_400_000, now)).toBe('vor 3 Tagen')
  expect([4, 5, 11, 18, 23].map(greeting)).toEqual([
    'Noch wach?',
    'Guten Morgen',
    'Guten Tag',
    'Guten Abend',
    'Noch wach?'
  ])
})
