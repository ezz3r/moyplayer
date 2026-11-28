import type { Clip, ClipMeta, MediaRecord } from '../../../shared/types'
import { formatDay } from './format'

/** 'all', 'favorites', 'folder:<name>' or 'tag:<name>'. */
export type View = string

export const SORTS = {
  newest: 'Neueste zuerst',
  oldest: 'Älteste zuerst',
  longest: 'Längste zuerst',
  largest: 'Größte zuerst',
  name: 'Name'
}

export type Sort = keyof typeof SORTS

export type Row = { type: 'header'; label: string } | { type: 'clips'; clips: Clip[] }

interface Filter {
  view: View
  query: string
  sort: Sort
  metaOf: (id: string) => ClipMeta
  media: MediaRecord
}

export function viewTitle(view: View): string {
  if (view === 'all') return 'Alle Clips'
  if (view === 'favorites') return 'Favoriten'
  return view.slice(view.indexOf(':') + 1)
}

export const titleOf = (clip: Clip, meta: ClipMeta): string => meta.title || clip.name

/** The clips of a view that contain every search word, in the chosen order. */
export function filterClips(clips: Clip[], { view, query, sort, metaOf, media }: Filter): Clip[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const found = clips.filter((clip) => {
    const meta = metaOf(clip.id)
    if (view === 'favorites' && !meta.favorite) return false
    if (view.startsWith('folder:') && clip.folder !== view.slice(7)) return false
    if (view.startsWith('tag:') && !meta.tags?.includes(view.slice(4))) return false
    const text = [meta.title, clip.name, clip.folder, ...(meta.tags ?? [])].join(' ').toLowerCase()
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
