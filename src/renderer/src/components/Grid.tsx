import { useVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Clip, MediaRecord } from '../../../shared/types'
import { formatDate, formatTime } from '../lib/format'
import { buildRows } from '../lib/view'
import { Card } from './Card'

const MIN_CARD = 264
const GAP = 20
const PADDING = 28
const CARD_TEXT = 54
const HEADER = 48

interface Props {
  clips: Clip[]
  media: MediaRecord
  byDay: boolean
  /** Changes when the user switches the view, which scrolls back to the top. */
  viewKey: string
  onOpen: (id: string) => void
}

export function Grid({ clips, media, byDay, viewKey, onOpen }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const element = scroller.current!
    const observer = new ResizeObserver(() => setWidth(element.clientWidth - PADDING * 2))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const columns = Math.max(1, Math.floor((width + GAP) / (MIN_CARD + GAP)))
  const cardWidth = (width - GAP * (columns - 1)) / columns
  const rowHeight = Math.round((cardWidth * 9) / 16) + CARD_TEXT + GAP
  const rows = useMemo(() => buildRows(clips, columns, byDay), [clips, columns, byDay])

  // Safe here: the virtualizer is only used inside this component.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: width > 0 ? rows.length : 0,
    getScrollElement: () => scroller.current,
    estimateSize: (index) => (rows[index].type === 'header' ? HEADER : rowHeight),
    overscan: 3
  })

  useLayoutEffect(() => virtualizer.measure(), [virtualizer, rows, rowHeight])
  useEffect(() => scroller.current?.scrollTo(0, 0), [viewKey])

  return (
    <div className="grid" ref={scroller}>
      <div className="grid-body" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((item) => {
          const row = rows[item.index]
          if (!row) return null
          return (
            <div
              key={row.type === 'header' ? row.label : row.clips[0].id}
              className="grid-row"
              style={{ height: item.size, transform: `translateY(${item.start}px)` }}
            >
              {row.type === 'header' ? (
                <h2>{row.label}</h2>
              ) : (
                <div className="cards" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
                  {row.clips.map((clip) => (
                    <Card
                      key={clip.id}
                      clip={clip}
                      media={media[clip.id]}
                      date={byDay ? formatTime(clip.mtime) : formatDate(clip.mtime)}
                      onOpen={onOpen}
                    />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
