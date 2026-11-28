import type { Clip } from '../../../shared/types'
import { formatAgo, formatClock, formatLongDate, greeting } from '../lib/format'
import { gameName } from '../lib/games'
import { useNow } from '../lib/useNow'
import { Icon } from './Icon'

/** Head card with a running clock and when the last clip came in. */
export function Greeting({ latest, onPlay }: { latest: Clip; onPlay: (id: string) => void }) {
  const now = useNow(1000)

  return (
    <section className="home-section greeting">
      <div>
        <h2>{greeting(new Date(now).getHours())}</h2>
        <p className="clock">{formatClock(now)}</p>
        <p className="muted">{formatLongDate(now)}</p>
      </div>
      <div className="greeting-latest">
        <p>
          Letzter Clip <strong>{formatAgo(latest.mtime, now)}</strong>
          <span className="muted">{gameName(latest.folder)}</span>
        </p>
        <button className="button primary" onClick={() => onPlay(latest.id)}>
          <Icon name="play" size={16} /> Abspielen
        </button>
      </div>
    </section>
  )
}
