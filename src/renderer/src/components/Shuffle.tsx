import { useMemo, useState } from 'react'
import type { Clip, ClipMeta } from '../../../shared/types'
import { gameName, listGames } from '../lib/games'
import { randomPool, type Mix } from '../lib/view'
import { GamePicker } from './GamePicker'
import { Icon } from './Icon'

const PERIODS = [
  { days: 0, label: 'Alle Clips', icon: 'film' },
  { days: 30, label: 'Letzte 30 Tage', icon: 'calendar' },
  { days: 7, label: 'Letzte 7 Tage', icon: 'calendar' }
] as const

const FILTERS = [
  { key: 'unseen', label: 'Nur ungesehene' },
  { key: 'favorites', label: 'Nur Favoriten' }
] as const

const countText = (count: number): string => `${count} ${count === 1 ? 'Clip' : 'Clips'}`

interface Props {
  clips: Clip[]
  mix: Mix
  onChange: (mix: Mix) => void
  metaOf: (id: string) => ClipMeta
  onStart: (ids: string[]) => void
}

/** Chooses what the random mode plays. */
export function Shuffle({ clips, mix, onChange, metaOf, onStart }: Props) {
  // One fixed "now" per visit keeps the numbers stable while choosing.
  const [now] = useState(Date.now)
  const games = useMemo(() => listGames(clips), [clips])
  const pool = (change: Partial<Mix>): Clip[] =>
    randomPool(clips, { ...mix, ...change }, metaOf, now)
  const chosen = pool({})
  // Every game in the dropdown counts what the other choices leave of it.
  const perGame = new Map<string, number>()
  for (const clip of pool({ games: [] })) {
    const name = gameName(clip.folder)
    perGame.set(name, (perGame.get(name) ?? 0) + 1)
  }

  return (
    <div className="mix">
      <h2>Was soll gemischt werden?</h2>

      <div className="tiles" role="group" aria-label="Zeitraum">
        {PERIODS.map(({ days, label, icon }) => (
          <button
            key={days}
            className="tile"
            aria-pressed={mix.days === days}
            onClick={() => onChange({ ...mix, days })}
          >
            <Icon name={icon} size={26} />
            <strong>{label}</strong>
            <span className="muted">{countText(pool({ days }).length)}</span>
          </button>
        ))}
      </div>

      <div className="mix-options">
        <div className="mix-row">
          <span>Spiele</span>
          <GamePicker
            multiple
            games={games.map((game) => ({ ...game, count: perGame.get(game.name) ?? 0 }))}
            value={mix.games}
            onChange={(next) => onChange({ ...mix, games: next })}
          />
        </div>
        {FILTERS.map(({ key, label }) => (
          <label className="mix-row" key={key}>
            <span className="mix-check">
              <input
                type="checkbox"
                checked={mix[key]}
                onChange={(event) => onChange({ ...mix, [key]: event.target.checked })}
              />
              {label}
            </span>
            <span className="muted">{countText(pool({ [key]: true }).length)}</span>
          </label>
        ))}
      </div>

      <button
        className="button primary mix-start"
        disabled={!chosen.length}
        onClick={() => onStart(chosen.map((c) => c.id))}
      >
        <Icon name="shuffle" /> Zufall starten ({countText(chosen.length)})
      </button>
      {/* Always there, so screen readers announce it and nothing jumps. */}
      <p className="muted" role="status">
        {!chosen.length && 'Keine Clips passen zu dieser Auswahl.'}
      </p>
    </div>
  )
}
