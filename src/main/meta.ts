import { cleanTags } from '../shared/tags'
import type { ClipMeta } from '../shared/types'

/** Validates a patch coming from the renderer and merges it. Empty values are removed. */
export function mergeMeta(old: ClipMeta, patch: unknown): ClipMeta {
  const next: ClipMeta = { ...old }
  const { position, title, favorite, tags, seen } = (patch ?? {}) as Record<string, unknown>
  if (typeof position === 'number' && Number.isFinite(position)) {
    next.position = position > 0 ? position : undefined
  }
  if (typeof title === 'string') next.title = title.trim().slice(0, 200) || undefined
  if (typeof favorite === 'boolean') next.favorite = favorite || undefined
  if (typeof seen === 'boolean') next.seen = seen || undefined
  if (Array.isArray(tags)) {
    const clean = cleanTags(tags.filter((tag) => typeof tag === 'string'))
    next.tags = clean.length ? clean : undefined
  }
  return JSON.parse(JSON.stringify(next))
}
