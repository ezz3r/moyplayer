import { formatDate } from '../lib/format'
import type { DayCount } from '../lib/stats'

const LEVELS = 4

/** Calendar of one square per day, brighter for more clips. Weeks are columns, Monday on top. */
export function Activity({ days }: { days: DayCount[] }) {
  const max = Math.max(1, ...days.map((day) => day.count))
  const level = (count: number): number => Math.ceil((count / max) * LEVELS)
  const active = days.filter((day) => day.count)
  const text = (day: DayCount): string =>
    `${formatDate(day.start)}: ${day.count} ${day.count === 1 ? 'Clip' : 'Clips'}`

  return (
    <>
      <div className="heat" aria-hidden="true">
        {days.map((day) => (
          <span key={day.start} data-level={level(day.count)} title={text(day)} />
        ))}
      </div>
      <div className="heat-foot muted" aria-hidden="true">
        <span>seit {formatDate(days[0].start)}</span>
        <span className="heat-legend">
          weniger
          {Array.from({ length: LEVELS + 1 }, (_, i) => (
            <span key={i} data-level={i} />
          ))}
          mehr
        </span>
      </div>
      <p className="sr-only">
        {active.length
          ? `Tage mit Clips: ${active.map(text).join(', ')}`
          : 'Keine Clips in diesem Zeitraum.'}
      </p>
    </>
  )
}
