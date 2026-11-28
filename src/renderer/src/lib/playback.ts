import type { Section } from '../../../shared/section'

/** Where to resume a clip: not right at the start and not just before the end. */
export function resumePosition(position: number, duration: number): number {
  return position > 3 && position < duration - 3 ? position : 0
}

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2]

export function stepSpeed(speed: number, direction: 1 | -1): number {
  const index = SPEEDS.indexOf(speed) + direction
  return SPEEDS[Math.min(Math.max(index, 0), SPEEDS.length - 1)]
}

/** Moves one end of the section. The other end gives way if the two would cross. */
export function moveTrim(
  section: Section,
  edge: keyof Section,
  time: number,
  duration: number
): Section {
  if (edge === 'start') return { start: time, end: section.end > time ? section.end : duration }
  return { start: section.start < time ? section.start : 0, end: time }
}

/** A new random order with every item exactly once (Fisher-Yates). */
export function shuffle<T>(items: T[], random = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
