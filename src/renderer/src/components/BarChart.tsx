export interface Bar {
  key: number
  count: number
  /** Names the bar in the tooltip and in the table. */
  label: string
  /** Text below the bar, empty for most. */
  axis: string
}

const clipsText = (count: number): string => `${count} ${count === 1 ? 'Clip' : 'Clips'}`

/** Single series bar chart. Exact values show on hover, and as a table for screen readers. */
export function BarChart({ bars, caption }: { bars: Bar[]; caption: string }) {
  const max = Math.max(1, ...bars.map((bar) => bar.count))
  // Only the last record bar is labelled, ties would repeat the same number.
  const peak = bars.findLastIndex((bar) => bar.count === max)

  return (
    <>
      <div className="chart" aria-hidden="true">
        {bars.map((bar, index) => (
          <div className="chart-column" key={bar.key}>
            <div className="chart-plot">
              <div className="chart-bar" style={{ height: `${(bar.count / max) * 100}%` }}>
                {index === peak && <span className="chart-peak">{bar.count}</span>}
              </div>
              <span className="chart-tip">
                <strong>{clipsText(bar.count)}</strong>
                {bar.label}
              </span>
            </div>
            <span className="chart-axis">{bar.axis}</span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.key}>
              <th scope="row">{bar.label}</th>
              <td>{bar.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
