import { formatSize, formatTotal } from '../lib/format'
import type { Period } from '../lib/stats'
import { Section } from './Section'

interface Props {
  current: Period
  previous: Period
}

/** This week beside the whole week before it. */
export function WeekReport({ current, previous }: Props) {
  const change = current.count - previous.count
  const rows = [
    { label: 'Neue Clips', now: current.count, before: previous.count },
    {
      label: 'Material',
      now: formatTotal(current.seconds),
      before: formatTotal(previous.seconds)
    },
    { label: 'Speicher', now: formatSize(current.bytes), before: formatSize(previous.bytes) },
    { label: 'Meistgeclippt', now: current.game ?? '–', before: previous.game ?? '–' }
  ]

  return (
    <Section
      icon="calendar"
      title="Diese Woche"
      action={
        <span className={change > 0 ? 'trend up' : 'trend'}>
          {change > 0 ? `+${change}` : change < 0 ? `−${-change}` : '±0'} Clips
        </span>
      }
    >
      <dl className="week-report">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>
              {row.label}
              <small className="muted">Letzte Woche: {row.before}</small>
            </dt>
            <dd>{row.now}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}
