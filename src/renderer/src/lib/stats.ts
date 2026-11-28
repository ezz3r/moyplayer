import type { Clip, MediaRecord } from '../../../shared/types'
import { listGames, type Game } from './games'

export const WEEKS = 12

/** Monday 00:00 (local time) of the week a moment lies in, moved back by `weeksAgo` weeks. */
export function weekStart(timestamp: number, weeksAgo = 0): number {
  const date = new Date(timestamp)
  const sinceMonday = (date.getDay() + 6) % 7
  const day = date.getDate() - sinceMonday - weeksAgo * 7
  return new Date(date.getFullYear(), date.getMonth(), day).getTime()
}

export interface Summary {
  clips: number
  bytes: number
  /** Total length of the clips whose length is known, and how many those are. */
  seconds: number
  measured: number
  /** Clips per week, oldest first, ending with the current week. */
  weeks: { start: number; count: number }[]
  games: Game[]
}

export function summarize(clips: Clip[], media: MediaRecord, now: number): Summary {
  const weeks = Array.from({ length: WEEKS }, (_, i) => ({
    start: weekStart(now, WEEKS - 1 - i),
    count: 0
  }))
  const byStart = new Map(weeks.map((week) => [week.start, week]))
  let bytes = 0
  let seconds = 0
  let measured = 0
  for (const clip of clips) {
    bytes += clip.size
    const duration = media[clip.id]?.duration
    if (duration) {
      seconds += duration
      measured++
    }
    const week = byStart.get(weekStart(clip.mtime))
    if (week) week.count++
  }
  return { clips: clips.length, bytes, seconds, measured, weeks, games: listGames(clips) }
}

const DAY = 86_400_000
export const ACTIVITY_WEEKS = 26

/** Midnight (local time) of the day a moment lies in, moved back by `daysAgo` days. */
export function dayStart(timestamp: number, daysAgo = 0): number {
  const date = new Date(timestamp)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysAgo).getTime()
}

/** Whole calendar days from `timestamp` until `now`. */
export const daysBetween = (timestamp: number, now: number): number =>
  // Rounded, because a day with a clock change is not exactly 24 hours long.
  Math.round((dayStart(now) - dayStart(timestamp)) / DAY)

function countByDay(clips: Clip[]): Map<number, number> {
  const days = new Map<number, number>()
  for (const clip of clips) {
    const day = dayStart(clip.mtime)
    days.set(day, (days.get(day) ?? 0) + 1)
  }
  return days
}

export interface DayCount {
  start: number
  count: number
}

/** Clips per day, from the Monday some weeks ago until today. */
export function activity(clips: Clip[], now: number, weeks = ACTIVITY_WEEKS): DayCount[] {
  const counts = countByDay(clips)
  const length = daysBetween(weekStart(now, weeks - 1), now) + 1
  return Array.from({ length }, (_, i) => {
    const start = dayStart(now, length - 1 - i)
    return { start, count: counts.get(start) ?? 0 }
  })
}

/** Clips per hour of the day and per weekday, Monday first. */
export function habits(clips: Clip[]): { hours: number[]; weekdays: number[] } {
  const hours = Array<number>(24).fill(0)
  const weekdays = Array<number>(7).fill(0)
  for (const clip of clips) {
    const date = new Date(clip.mtime)
    hours[date.getHours()]++
    weekdays[(date.getDay() + 6) % 7]++
  }
  return { hours, weekdays }
}

/** Clips old enough to be a look back. */
export const oldClips = (clips: Clip[], now: number): Clip[] =>
  clips.filter((clip) => daysBetween(clip.mtime, now) > 30)

export interface Period {
  count: number
  seconds: number
  bytes: number
  /** The game with the most clips. */
  game: string | undefined
}

/** This week so far and the whole week before it. */
export function weekReport(clips: Clip[], media: MediaRecord, now: number) {
  const period = (from: number, to: number): Period => {
    const own = clips.filter((clip) => clip.mtime >= from && clip.mtime < to)
    return {
      count: own.length,
      seconds: own.reduce((sum, clip) => sum + (media[clip.id]?.duration ?? 0), 0),
      bytes: own.reduce((sum, clip) => sum + clip.size, 0),
      game: listGames(own).sort((a, b) => b.count - a.count)[0]?.name
    }
  }
  const start = weekStart(now)
  return { current: period(start, Infinity), previous: period(weekStart(now, 1), start) }
}
