import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Section } from '../../../shared/section'
import { formatDuration } from '../lib/format'

interface Props {
  video: RefObject<HTMLVideoElement | null>
  src: string
  duration: number
  /** The part being cut out, marked on the timeline. */
  section?: Section
}

/** Timeline with a frame preview under the pointer. */
export function SeekBar({ video, src, duration, section }: Props) {
  const [time, setTime] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  const preview = useRef<HTMLVideoElement>(null)
  const target = useRef(0)

  // Follows the video every frame; timeupdate alone only fires a few times per second.
  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      setTime(video.current?.currentTime ?? 0)
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [video])

  // One seek at a time: the latest pointer position is picked up when the last seek is done.
  const seekPreview = (): void => {
    const element = preview.current
    if (element && !element.seeking && Math.abs(element.currentTime - target.current) > 0.05) {
      element.currentTime = target.current
    }
  }

  const percent = duration ? (time / duration) * 100 : 0

  return (
    <div
      className="seek"
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        const fraction = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1)
        target.current = fraction * duration
        setHover(fraction)
        seekPreview()
      }}
      onPointerLeave={() => setHover(null)}
    >
      <div
        className="seek-preview"
        hidden={hover === null}
        style={{ '--at': hover ?? 0 } as object}
      >
        <video ref={preview} src={src} muted preload="auto" onSeeked={seekPreview} />
        <span>{formatDuration((hover ?? 0) * duration)}</span>
      </div>
      <span className="seek-track">
        <input
          type="range"
          aria-label="Position"
          aria-valuetext={formatDuration(time)}
          min={0}
          max={duration || 1}
          step="any"
          value={time}
          style={{ '--fill': `${percent}%` } as object}
          onChange={(event) => {
            const next = Number(event.target.value)
            if (video.current) video.current.currentTime = next
            setTime(next)
          }}
        />
        {section && duration > 0 && (
          <span
            className="seek-section"
            style={{ '--from': section.start / duration, '--to': section.end / duration } as object}
          />
        )}
      </span>
      <span className="seek-time">
        {formatDuration(time)} / {formatDuration(duration)}
      </span>
    </div>
  )
}
