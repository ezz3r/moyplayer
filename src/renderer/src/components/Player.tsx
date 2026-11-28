import { useEffect, useRef, useState } from 'react'
import { formatDate, formatSize, formatTime } from '../lib/format'
import { Icon } from './Icon'
import { Playback, type PlaybackProps } from './Playback'

type Props = Omit<PlaybackProps, 'onFullscreen'> & { position: string }

/** Overlay around the playback. Stays mounted between clips, so fullscreen survives. */
export function Player({ position, ...playback }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [idle, setIdle] = useState(false)
  const timer = useRef<number>(undefined)
  const { clip, media, onClose } = playback

  useEffect(() => {
    root.current!.focus()
    return () => {
      clearTimeout(timer.current)
      if (document.fullscreenElement) document.exitFullscreen()
    }
  }, [])

  // Controls and pointer hide in fullscreen while the mouse rests.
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
    <div
      className={idle ? 'player idle' : 'player'}
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-label={clip.name}
      onPointerMove={wake}
    >
      <header className="player-bar">
        <button className="button" onClick={onClose}>
          <Icon name="back" /> Zurück
        </button>
        <div className="player-title">
          <h2>{clip.name}</h2>
          <p className="muted">
            {[
              clip.folder,
              `${formatDate(clip.mtime)}, ${formatTime(clip.mtime)}`,
              media?.height ? `${media.width} × ${media.height}` : '',
              media?.fps ? `${Math.round(media.fps)} FPS` : '',
              formatSize(clip.size)
            ]
              .filter(Boolean)
              .map((text) => (
                <span key={text}>{text}</span>
              ))}
          </p>
        </div>
        <span className="muted">{position}</span>
      </header>
      <Playback key={clip.id} {...playback} onFullscreen={fullscreen} />
    </div>
  )
}
