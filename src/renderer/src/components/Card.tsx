import { memo, useEffect, useRef, useState } from 'react'
import type { Clip, MediaInfo } from '../../../shared/types'
import { formatDuration, formatSize } from '../lib/format'
import { Icon } from './Icon'

interface Props {
  clip: Clip
  media: MediaInfo | undefined
  date: string
  onOpen: (id: string) => void
}

export const Card = memo(function Card({ clip, media, date, onOpen }: Props) {
  const [preview, setPreview] = useState(false)
  const [image, setImage] = useState<{ src: string; ok: boolean }>()
  const timer = useRef<number>(undefined)
  const src = `clip://thumb/${clip.id}?v=${clip.mtime}`
  const state = image?.src === src ? (image.ok ? 'ready' : 'failed') : 'loading'

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <article className="card">
      <button
        className="card-open"
        onClick={() => {
          clearTimeout(timer.current)
          setPreview(false)
          onOpen(clip.id)
        }}
        onPointerEnter={() => (timer.current = window.setTimeout(() => setPreview(true), 350))}
        onPointerLeave={() => {
          clearTimeout(timer.current)
          setPreview(false)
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
        <span className="card-title" title={clip.name}>
          {clip.name}
        </span>
        <span className="card-meta">
          <span>{date}</span>
          <span>{formatSize(clip.size)}</span>
        </span>
      </button>
    </article>
  )
})
