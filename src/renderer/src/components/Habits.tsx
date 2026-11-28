import type { Clip } from '../../../shared/types'
import { habits } from '../lib/stats'
import { BarChart } from './BarChart'
import { Section } from './Section'

const WEEKDAYS = [
  'montags',
  'dienstags',
  'mittwochs',
  'donnerstags',
  'freitags',
  'samstags',
  'sonntags'
]

/** At which times of day the clips are made. `clips` is not empty. */
export function Habits({ clips }: { clips: Clip[] }) {
  const { hours, weekdays } = habits(clips)
  const hour = hours.indexOf(Math.max(...hours))
  const weekday = WEEKDAYS[weekdays.indexOf(Math.max(...weekdays))]

  return (
    <Section icon="clock" title="Wann du clippst">
      <p className="muted">
        Meistens zwischen {hour} und {(hour + 1) % 24} Uhr, am häufigsten {weekday}.
      </p>
      <BarChart
        caption="Clips je Uhrzeit"
        bars={hours.map((count, i) => ({
          key: i,
          count,
          label: `${i} bis ${(i + 1) % 24} Uhr`,
          axis: i % 6 === 0 ? `${i} Uhr` : ''
        }))}
      />
    </Section>
  )
}
