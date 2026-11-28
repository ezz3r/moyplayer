import type { Clip, ClipMeta, MediaRecord } from '../../../shared/types'
import { formatDay } from './format'
import { defaultTitle, gameName } from './games'

export const SORTS = {
  newest: 'Neueste zuerst',
  oldest: 'Älteste zuerst',
  longest: 'Längste zuerst',
  largest: 'Größte zuerst',
  name: 'Name'
}

export type Sort = keyof typeof SORTS

export type Row = { type: 'header'; label: string } | { type: 'clips'; clips: Clip[] }

export interface Filter {
  /** Game name, empty for all games. */
  game: string
  favorites: boolean
  query: string
  sort: Sort
  metaOf: (id: string) => ClipMeta
  media: MediaRecord
}

export const titleOf = (clip: Clip, meta: ClipMeta): string => meta.title || defaultTitle(clip)

/** Never opened. A stored position counts as opened, for clips watched by earlier versions. */
export const isUnseen = (meta: ClipMeta): boolean => !meta.seen && !meta.position

/** The clips that pass the filters and contain every search word, in the chosen order. */
export function filterClips(clips: Clip[], filter: Filter): Clip[] {
  const { game, favorites, query, sort, metaOf, media } = filter
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const found = clips.filter((clip) => {
    const meta = metaOf(clip.id)
    if (favorites && !meta.favorite) return false
    const name = gameName(clip.folder)
    if (game && name !== game) return false
    const parts = [meta.title, clip.name, name, ...(meta.tags ?? [])]
    const text = parts.join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })
  const compare: Record<Sort, (a: Clip, b: Clip) => number> = {
    newest: (a, b) => b.mtime - a.mtime,
    oldest: (a, b) => a.mtime - b.mtime,
    longest: (a, b) => (media[b.id]?.duration ?? 0) - (media[a.id]?.duration ?? 0),
    largest: (a, b) => b.size - a.size,
    name: (a, b) =>
      titleOf(a, metaOf(a.id)).localeCompare(titleOf(b, metaOf(b.id)), 'de', { numeric: true })
  }
  return found.sort(compare[sort])
}

/** What the random mode picks from. */
export interface Mix {
  /** Only clips of the last so many days, 0 for all. */
  days: number
  favorites: boolean
  unseen: boolean
  /** Game names, empty for all games. */
  games: string[]
}

export const EVERYTHING: Mix = { days: 0, favorites: false, unseen: false, games: [] }

export function randomPool(
  clips: Clip[],
  mix: Mix,
  metaOf: (id: string) => ClipMeta,
  now: number
): Clip[] {
  const since = mix.days ? now - mix.days * 86_400_000 : 0
  return clips.filter(
    (clip) =>
      clip.mtime >= since &&
      (!mix.favorites || metaOf(clip.id).favorite) &&
      (!mix.unseen || isUnseen(metaOf(clip.id))) &&
      (!mix.games.length || mix.games.includes(gameName(clip.folder)))
  )
}

/** How many cards of at least `min` pixels fit side by side. */
export const columnsFor = (width: number, min: number, gap: number): number =>
  Math.max(1, Math.floor((width + gap) / (min + gap)))

/** Splits clips into grid rows. With `byDay`, every day starts with a header row. */
export function buildRows(clips: Clip[], columns: number, byDay: boolean): Row[] {
  const rows: Row[] = []
  let label = ''
  let current: Clip[] | undefined
  for (const clip of clips) {
    const next = byDay ? formatDay(clip.mtime) : ''
    if (next !== label) {
      label = next
      rows.push({ type: 'header', label })
      current = undefined
    }
    if (!current || current.length === columns) {
      current = []
      rows.push({ type: 'clips', clips: current })
    }
    current.push(clip)
  }
  return rows
}

/** Selection after a click: toggles one clip, or adds the range from the last clicked one. */
export function select(
  selected: string[],
  order: string[],
  id: string,
  anchor: string | undefined,
  range: boolean
): string[] {
  const from = anchor ? order.indexOf(anchor) : -1
  if (range && from >= 0) {
    const to = order.indexOf(id)
    const span = order.slice(Math.min(from, to), Math.max(from, to) + 1)
    return [...new Set([...selected, ...span])]
  }
  return selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]
}
