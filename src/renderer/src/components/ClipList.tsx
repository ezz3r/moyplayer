import type { MouseEvent } from 'react'
import type { Clip } from '../../../shared/types'
import { formatDate, formatTime } from '../lib/format'
import { gameName } from '../lib/games'
import { Cover } from './Cover'

export interface ClipListActions {
  play: (id: string, playlist: string[]) => void
  menu: (id: string, playlist: string[], event: MouseEvent) => void
  drag: (id: string) => void
}

interface Props {
  clips: Clip[]
  actions: ClipListActions
  /** How far a clip was watched, from 0 to 1, to show a bar. */
  progress?: (clip: Clip) => number
}

/** Compact rows with picture, game and date. */
export function ClipList({ clips, actions, progress }: Props) {
  const ids = clips.map((c) => c.id)
  return (
    <ul className="clip-list">
      {clips.map((clip) => (
        <li key={clip.id}>
          <button
            className="clip-row"
            draggable
            onClick={() => actions.play(clip.id, ids)}
            onContextMenu={(event) => {
              event.preventDefault()
              actions.menu(clip.id, ids, event)
            }}
            onDragStart={(event) => {
              event.preventDefault()
              actions.drag(clip.id)
            }}
          >
            <Cover clip={clip} />
            <span className="clip-row-main">
              <strong>{gameName(clip.folder)}</strong>
              {progress && (
                <span className="clip-progress">
                  <span style={{ width: `${Math.min(progress(clip), 1) * 100}%` }} />
                </span>
              )}
            </span>
            <span className="clip-row-date">
              <span>{formatDate(clip.mtime)}</span>
              <span className="muted">{formatTime(clip.mtime)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
