import type { ClipMeta } from '../shared/types'

/** Validates a patch coming from the renderer and merges it. Empty values are removed. */
export function mergeMeta(old: ClipMeta, patch: unknown): ClipMeta {
  const next: ClipMeta = { ...old }
  const { position } = (patch ?? {}) as Record<string, unknown>
  if (typeof position === 'number' && Number.isFinite(position)) {
    next.position = position > 0 ? position : undefined
  }
  return JSON.parse(JSON.stringify(next))
}
