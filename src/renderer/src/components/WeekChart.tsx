import { formatShortDate } from '../lib/format'
import type { Summary } from '../lib/stats'

/** Single series bar chart. Exact values show on hover and focus, and as a table for readers. */
export function WeekChart({ weeks }: { weeks: Summary['weeks'] }) {
  const max = Math.max(1, ...weeks.map((week) => week.count))
  // Only the most recent record week is labelled, ties would repeat the same number.
  const peak = weeks.findLastIndex((week) => week.count === max)
  const label = (start: number): string => `Woche ab ${formatShortDate(start)}`

  return (
    <>
      <div className="chart" aria-hidden="true">
        {weeks.map((week, index) => (
          <div className="chart-column" key={week.start}>
            <div className="chart-plot">
              <div
                className="chart-bar"
                style={{ height: `${(week.count / max) * 100}%` }}
                data-empty={!week.count || undefined}
              >
                {index === peak && <span className="chart-peak">{week.count}</span>}
              </div>
              <span className="chart-tip">
                <strong>
                  {week.count} {week.count === 1 ? 'Clip' : 'Clips'}
                </strong>
                {label(week.start)}
              </span>
            </div>
            {/* Every third week and the current one, so the labels never collide. */}
            <span className="chart-axis">
              {(weeks.length - 1 - index) % 3 === 0 ? formatShortDate(week.start) : ''}
            </span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>Clips pro Woche</caption>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.start}>
              <th scope="row">{label(week.start)}</th>
              <td>{week.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
