/** A part of a clip, in seconds. */
export interface Section {
  start: number
  end: number
}

export function isSection(value: unknown): value is Section {
  const { start, end } = (value ?? {}) as Partial<Section>
  return Number.isFinite(start) && Number.isFinite(end) && start! >= 0 && end! - start! >= 0.1
}
