import { useMemo, useState } from 'react'
import type { Clip, ClipMeta } from '../../../shared/types'
import { gameName, listGames, type Game } from '../lib/games'
import { randomPool, type Mix } from '../lib/view'
import { Icon, type IconName } from './Icon'

const PERIODS = [
  { days: 0, label: 'Alle Clips', icon: 'film' },
  { days: 7, label: 'Letzte 7 Tage', icon: 'calendar' },
  { days: 30, label: 'Letzte 30 Tage', icon: 'calendar' }
] as const

const FILTERS = [
  { key: 'favorites', label: 'Nur Favoriten', icon: 'star' },
  { key: 'unseen', label: 'Nur ungesehene', icon: 'eye' }
] as const

const countText = (count: number): string => `${count} ${count === 1 ? 'Clip' : 'Clips'}`

interface TileProps {
  icon: IconName
  label: string
  count: number
  pressed: boolean
  onClick: () => void
}

function Tile({ icon, label, count, pressed, onClick }: TileProps) {
  return (
    <button className="tile" aria-pressed={pressed} onClick={onClick}>
      <Icon name={icon} size={28} />
      <strong>{label}</strong>
      <span className="muted">{countText(count)}</span>
    </button>
  )
}

interface GameTileProps {
  game: Game
  count: number
  pressed: boolean
  onClick: () => void
}

function GameTile({ game, count, pressed, onClick }: GameTileProps) {
  const [failed, setFailed] = useState(false)
  return (
    <button
      className="game-tile"
      aria-pressed={pressed}
      // A chosen game stays clickable, so it can always be taken out again.
      disabled={!count && !pressed}
      onClick={onClick}
    >
      {!failed && (
        <img
          src={`clip://thumb/${game.latest.id}?v=${game.latest.mtime}`}
          alt=""
          draggable={false}
          onError={() => setFailed(true)}
        />
      )}
      {pressed && (
        <span className="game-check">
          <Icon name="check" size={16} />
        </span>
      )}
      <span className="game-tile-text">
        <strong>{game.name}</strong>
        <span>{countText(count)}</span>
      </span>
    </button>
  )
}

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
  // Every game tile counts what the other choices leave of it.
  const anyGame = pool({ games: [] })
  const perGame = new Map<string, number>()
  for (const clip of anyGame) {
    const name = gameName(clip.folder)
    perGame.set(name, (perGame.get(name) ?? 0) + 1)
  }
  const toggleGame = (name: string): void =>
    onChange({
      ...mix,
      games: mix.games.includes(name)
        ? mix.games.filter((other) => other !== name)
        : [...mix.games, name]
    })

  return (
    <div className="mix">
      <section>
        <h2>Zeitraum</h2>
        <div className="tiles">
          {PERIODS.map(({ days, label, icon }) => (
            <Tile
              key={days}
              icon={icon}
              label={label}
              count={pool({ days }).length}
              pressed={mix.days === days}
              onClick={() => onChange({ ...mix, days })}
            />
          ))}
        </div>
      </section>

      <section>
        <h2>Filter</h2>
        <div className="tiles">
          {FILTERS.map(({ key, label, icon }) => (
            <Tile
              key={key}
              icon={icon}
              label={label}
              count={pool({ [key]: true }).length}
              pressed={mix[key]}
              onClick={() => onChange({ ...mix, [key]: !mix[key] })}
            />
          ))}
        </div>
      </section>

      <section>
        <h2>Spiele</h2>
        <div className="tiles games">
          <button
            className="tile"
            aria-pressed={!mix.games.length}
            onClick={() => onChange({ ...mix, games: [] })}
          >
            <Icon name="shuffle" size={28} />
            <strong>Alle Spiele</strong>
            <span className="muted">{countText(anyGame.length)}</span>
          </button>
          {games.map((game) => (
            <GameTile
              key={`${game.name} ${game.latest.id}`}
              game={game}
              count={perGame.get(game.name) ?? 0}
              pressed={mix.games.includes(game.name)}
              onClick={() => toggleGame(game.name)}
            />
          ))}
        </div>
      </section>

      <div className="mix-start glass">
        {!chosen.length && <span role="status">Keine Clips passen zu dieser Auswahl.</span>}
        <button
          className="button primary"
          disabled={!chosen.length}
          onClick={() => onStart(chosen.map((c) => c.id))}
        >
          <Icon name="shuffle" /> Zufall starten ({countText(chosen.length)})
        </button>
      </div>
    </div>
  )
}
