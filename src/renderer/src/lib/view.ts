import type { Clip } from '../../../shared/types'
import { formatDay } from './format'

/** 'all' or 'folder:<name>'. */
export type View = string

export type Row = { type: 'header'; label: string } | { type: 'clips'; clips: Clip[] }

export function filterClips(clips: Clip[], view: View): Clip[] {
  if (view.startsWith('folder:')) return clips.filter((c) => c.folder === view.slice(7))
  return clips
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
