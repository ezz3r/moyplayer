import { useEffect, useRef, useState } from 'react'
import { formatDate, formatSize, formatTime } from '../lib/format'
import { gameName } from '../lib/games'
import { readPref } from '../lib/usePref'
import type { MenuItem } from './ContextMenu'
import { Icon } from './Icon'
import { Playback, type PlaybackProps } from './Playback'

type Props = Omit<PlaybackProps, 'onFullscreen'> & {
  title: string
  position: string
  /** Random mode: shows large buttons to move on and back. */
  shuffle: boolean
  actions: MenuItem[]
}

/** Overlay around the playback. Stays mounted between clips, so fullscreen survives. */
export function Player({ title, position, shuffle, actions, ...playback }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [idle, setIdle] = useState(false)
  const timer = useRef<number>(undefined)
  const { clip, media, meta, onClose, onPrevious, onNext } = playback

  useEffect(() => {
    root.current!.focus()
    if (readPref('openFullscreen')) root.current!.requestFullscreen().catch(() => {})
    timer.current = window.setTimeout(() => setIdle(true), 2500)
    return () => {
      clearTimeout(timer.current)
      if (document.fullscreenElement) document.exitFullscreen()
    }
  }, [])

  // Controls and pointer hide while the video plays and mouse and keyboard rest.
  const wake = (): void => {
    setIdle(false)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setIdle(true), 2500)
  }

  const fullscreen = (): void => {
    if (document.fullscreenElement) document.exitFullscreen()
    else root.current!.requestFullscreen()
    wake()
  }

  return (
    // Pressing beside the player closes it. Not on click: a slider drag may end out there.
    <div
      className="player-backdrop"
      onPointerDown={(event) =>
        event.button === 0 && event.target === event.currentTarget && onClose()
      }
    >
      <div
        className={idle ? 'player idle' : 'player'}
        ref={root}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onPointerMove={wake}
        onKeyDown={wake}
        // Clicking a button must not focus it, or Space would repeat it instead of pausing.
        onMouseDown={(event) =>
          (event.target as Element).closest('button') && event.preventDefault()
        }
      >
        <header className="player-bar">
          <button className="control" aria-label="Zurück" title="Zurück (Esc)" onClick={onClose}>
            <Icon name="back" size={20} />
          </button>
          <div className="player-title">
            <h2>{title}</h2>
            <p className="muted">
              {[
                gameName(clip.folder),
                `${formatDate(clip.mtime)}, ${formatTime(clip.mtime)}`,
                media?.height ? `${media.width} × ${media.height}` : '',
                media?.fps ? `${Math.round(media.fps)} FPS` : '',
                formatSize(clip.size),
                ...(meta.tags ?? []).map((tag) => `#${tag}`)
              ]
                .filter(Boolean)
                .map((text) => (
                  <span key={text}>{text}</span>
                ))}
            </p>
          </div>
          {shuffle && (
            <span className="player-mode">
              <Icon name="shuffle" size={14} /> Zufall
            </span>
          )}
          <span className="muted">{position}</span>
          <div className="player-actions">
            {actions.map((action) => (
              <button
                key={action.label}
                className="control"
                aria-label={action.label}
                data-on={(action.icon === 'star' && meta.favorite) || undefined}
                title={action.label}
                onClick={action.run}
              >
                <Icon name={action.icon} />
              </button>
            ))}
          </div>
        </header>
        <Playback key={clip.id} {...playback} onFullscreen={fullscreen} />
        {shuffle && (
          <>
            <button
              className="button player-arrow previous"
              title="Vorheriger Clip (P)"
              disabled={!onPrevious}
              onClick={onPrevious}
            >
              <Icon name="frameBack" size={22} /> Zurück
            </button>
            <button
              className="button player-arrow next"
              title="Nächster Clip (N)"
              disabled={!onNext}
              onClick={onNext}
            >
              Weiter <Icon name="frameForward" size={22} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
