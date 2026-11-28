import { memo, useEffect, useRef, useState, type MouseEvent } from 'react'
import type { Clip, MediaInfo } from '../../../shared/types'
import { formatDuration } from '../lib/format'
import { readPref } from '../lib/usePref'
import { Icon } from './Icon'

export interface CardActions {
  /** A click opens the clip, or changes the selection (Ctrl, Shift or while selecting). */
  click: (id: string, event: MouseEvent) => void
  select: (id: string, range: boolean) => void
  favorite: (id: string) => void
  menu: (id: string, event: MouseEvent) => void
  drag: (id: string) => void
}

interface Props {
  clip: Clip
  media: MediaInfo | undefined
  date: string
  title: string
  game: string
  favorite: boolean
  selected: boolean
  selecting: boolean
  actions: CardActions
}

export const Card = memo(function Card(props: Props) {
  const { clip, media, date, title, game, favorite, selected, selecting, actions } = props
  const [preview, setPreview] = useState(false)
  const [image, setImage] = useState<{ src: string; ok: boolean }>()
  const timer = useRef<number>(undefined)
  const src = `clip://thumb/${clip.id}?v=${clip.mtime}`
  const state = image?.src === src ? (image.ok ? 'ready' : 'failed') : 'loading'

  useEffect(() => () => clearTimeout(timer.current), [])

  const stopPreview = (): void => {
    clearTimeout(timer.current)
    setPreview(false)
  }

  return (
    <article
      className={selected ? 'card selected' : selecting ? 'card selecting' : 'card'}
      draggable
      onDragStart={(event) => {
        event.preventDefault()
        stopPreview()
        actions.drag(clip.id)
      }}
      onContextMenu={(event) => {
        event.preventDefault()
        stopPreview()
        actions.menu(clip.id, event)
      }}
      onPointerEnter={() => {
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
        if (reduced || !readPref('hoverPreview')) return
        timer.current = window.setTimeout(() => setPreview(true), 350)
      }}
      onPointerLeave={stopPreview}
    >
      <button
        className="card-open"
        onClick={(event) => {
          stopPreview()
          actions.click(clip.id, event)
        }}
      >
        <span className={`thumb ${state}`}>
          {state === 'failed' && <Icon name="film" size={28} />}
          <img
            src={src}
            alt=""
            draggable={false}
            onLoad={() => setImage({ src, ok: true })}
            onError={() => setImage({ src, ok: false })}
          />
          {preview && <video src={`clip://video/${clip.id}?v=${clip.mtime}`} muted loop autoPlay />}
          {!!media?.duration && <span className="badge">{formatDuration(media.duration)}</span>}
        </span>
        <span className="card-title" title={title}>
          {title}
        </span>
        <span className="card-meta">
          <span className="card-game">{game}</span>
          <span>{date}</span>
        </span>
      </button>
      <button
        className="card-toggle select"
        aria-label={`${title} auswählen`}
        aria-pressed={selected}
        onClick={(event) => actions.select(clip.id, event.shiftKey)}
      >
        <Icon name="check" size={16} />
      </button>
      <button
        className="card-toggle star"
        aria-label={`Favorit: ${title}`}
        aria-pressed={favorite}
        onClick={() => actions.favorite(clip.id)}
      >
        <Icon name="star" size={16} />
      </button>
    </article>
  )
})
