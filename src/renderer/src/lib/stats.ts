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

/** The day with the most clips, the latest one of equals. */
export function bestDay(clips: Clip[]): DayCount | undefined {
  let best: DayCount | undefined
  for (const [start, count] of countByDay(clips)) {
    if (!best || count > best.count || (count === best.count && start > best.start)) {
      best = { start, count }
    }
  }
  return best
}

/**
 * Days in a row with clips: the longest run ever and the one still going. A run is still going
 * if its last day is today or yesterday.
 */
export function streaks(clips: Clip[], now: number): { longest: number; current: number } {
  const days = countByDay(clips)
  const runFrom = (day: number): number => {
    let length = 0
    while (days.has(day)) {
      length++
      day = dayStart(day, 1)
    }
    return length
  }
  let longest = 0
  for (const day of days.keys()) {
    // Only count from the last day of a run.
    if (!days.has(dayStart(day, -1))) longest = Math.max(longest, runFrom(day))
  }
  const today = dayStart(now)
  return { longest, current: runFrom(days.has(today) ? today : dayStart(now, 1)) }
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

export function records(clips: Clip[], media: MediaRecord): { longest?: Clip; largest?: Clip } {
  let longest: Clip | undefined
  let largest: Clip | undefined
  let seconds = 0
  for (const clip of clips) {
    const duration = media[clip.id]?.duration ?? 0
    if (duration > seconds) {
      longest = clip
      seconds = duration
    }
    if (!largest || clip.size > largest.size) largest = clip
  }
  return { longest, largest }
}

/** Clips old enough to be a look back. */
export const oldClips = (clips: Clip[], now: number): Clip[] =>
  clips.filter((clip) => daysBetween(clip.mtime, now) > 30)
