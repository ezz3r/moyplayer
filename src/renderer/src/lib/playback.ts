/** Where to resume a clip: not right at the start and not just before the end. */
export function resumePosition(position: number, duration: number): number {
  return position > 3 && position < duration - 3 ? position : 0
}

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2]

export function stepSpeed(speed: number, direction: 1 | -1): number {
  const index = SPEEDS.indexOf(speed) + direction
  return SPEEDS[Math.min(Math.max(index, 0), SPEEDS.length - 1)]
}
