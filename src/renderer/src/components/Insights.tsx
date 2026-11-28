import type { Clip, MediaRecord } from '../../../shared/types'
import { formatDate, formatDuration, formatSize } from '../lib/format'
import { gameName } from '../lib/games'
import { activity, ACTIVITY_WEEKS, bestDay, habits, records, streaks } from '../lib/stats'
import { Activity } from './Activity'
import { BarChart } from './BarChart'

const WEEKDAYS = [
  'montags',
  'dienstags',
  'mittwochs',
  'donnerstags',
  'freitags',
  'samstags',
  'sonntags'
]

const daysText = (count: number): string => `${count} ${count === 1 ? 'Tag' : 'Tage'}`

interface RecordProps {
  label: string
  value: string
  note?: string
  onClick?: () => void
}

function Record({ label, value, note, onClick }: RecordProps) {
  const content = (
    <>
      <span>
        {label}
        {note && <small className="muted">{note}</small>}
      </span>
      <strong>{value}</strong>
    </>
  )
  return (
    <li>
      {onClick ? (
        <button title="Abspielen" onClick={onClick}>
          {content}
        </button>
      ) : (
        <div>{content}</div>
      )}
    </li>
  )
}

interface Props {
  /** Not empty. */
  clips: Clip[]
  media: MediaRecord
  now: number
  onPlay: (id: string) => void
}

/** Activity calendar, time of day and records. */
export function Insights({ clips, media, now, onPlay }: Props) {
  const { hours, weekdays } = habits(clips)
  const hour = hours.indexOf(Math.max(...hours))
  const weekday = WEEKDAYS[weekdays.indexOf(Math.max(...weekdays))]
  const { longest, largest } = records(clips, media)
  const day = bestDay(clips)!
  const streak = streaks(clips, now)

  return (
    <>
      <section className="home-section">
        <header className="section-head">
          <h2>Aktivität</h2>
          <span className="muted">Letzte {ACTIVITY_WEEKS} Wochen</span>
        </header>
        <Activity days={activity(clips, now)} />
      </section>

      <div className="home-lists">
        <section className="home-section habits">
          <header className="section-head">
            <h2>Wann du clippst</h2>
          </header>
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
        </section>

        <section className="home-section">
          <header className="section-head">
            <h2>Rekorde</h2>
          </header>
          <ul className="records">
            {longest && (
              <Record
                label="Längster Clip"
                note={`${gameName(longest.folder)}, ${formatDate(longest.mtime)}`}
                value={formatDuration(media[longest.id].duration)}
                onClick={() => onPlay(longest.id)}
              />
            )}
            {largest && (
              <Record
                label="Größter Clip"
                note={`${gameName(largest.folder)}, ${formatDate(largest.mtime)}`}
                value={formatSize(largest.size)}
                onClick={() => onPlay(largest.id)}
              />
            )}
            <Record
              label="Bester Tag"
              note={formatDate(day.start)}
              value={`${day.count} ${day.count === 1 ? 'Clip' : 'Clips'}`}
            />
            <Record label="Längste Serie" note="Tage in Folge" value={daysText(streak.longest)} />
            <Record label="Aktuelle Serie" note="Tage in Folge" value={daysText(streak.current)} />
          </ul>
        </section>
      </div>
    </>
  )
}
