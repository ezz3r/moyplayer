import { useVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Clip, ClipMeta, MediaRecord } from '../../../shared/types'
import { formatDate, formatTime } from '../lib/format'
import { gameName } from '../lib/games'
import { CARD_SIZES } from '../lib/prefs'
import { usePref } from '../lib/usePref'
import { buildRows, titleOf } from '../lib/view'
import { Card, type CardActions } from './Card'

const GAP = 20
const PADDING = 20
const CARD_TEXT = 48
const HEADER = 46
/** Height of the toolbar the content scrolls under, as --titlebar in the styles. */
const TOOLBAR = 52
/** Space the dock takes at the bottom, as --dock in the styles. */
const DOCK = 96

interface Props {
  clips: Clip[]
  media: MediaRecord
  byDay: boolean
  /** Changes when the user switches the view, which scrolls back to the top. */
  viewKey: string
  metaOf: (id: string) => ClipMeta
  selected: Set<string>
  actions: CardActions
  /** The grid starts at the top of the window and scrolls under the toolbar. */
  underToolbar: boolean
}

export function Grid(props: Props) {
  const { clips, media, byDay, viewKey, metaOf, selected, actions, underToolbar } = props
  const scroller = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const element = scroller.current!
    const observer = new ResizeObserver(() => setWidth(element.clientWidth - PADDING * 2))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const [size] = usePref('cardSize')
  const minCard = CARD_SIZES[size as keyof typeof CARD_SIZES].width
  const columns = Math.max(1, Math.floor((width + GAP) / (minCard + GAP)))
  const cardWidth = (width - GAP * (columns - 1)) / columns
  const rowHeight = Math.round((cardWidth * 9) / 16) + CARD_TEXT + GAP
  const rows = useMemo(() => buildRows(clips, columns, byDay), [clips, columns, byDay])

  // Safe here: the virtualizer is only used inside this component.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: width > 0 ? rows.length : 0,
    getScrollElement: () => scroller.current,
    estimateSize: (index) => (rows[index].type === 'header' ? HEADER : rowHeight),
    overscan: 3,
    paddingStart: underToolbar ? TOOLBAR : 0,
    paddingEnd: DOCK
  })

  useLayoutEffect(() => {
    virtualizer.measure()
  }, [virtualizer, rows, rowHeight, underToolbar])
  // Braces matter: scrollTo returns a promise, which React would take for a cleanup function.
  useEffect(() => {
    scroller.current?.scrollTo(0, 0)
  }, [viewKey])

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
                      title={titleOf(clip, metaOf(clip.id))}
                      game={gameName(clip.folder)}
                      favorite={!!metaOf(clip.id).favorite}
                      selected={selected.has(clip.id)}
                      selecting={selected.size > 0}
                      actions={actions}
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
