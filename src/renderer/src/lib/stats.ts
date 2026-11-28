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
