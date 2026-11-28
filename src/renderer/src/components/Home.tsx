import { useMemo, useState, type MouseEvent } from 'react'
import type { Clip, ClipMeta, MediaRecord } from '../../../shared/types'
import { formatDate, formatSize, formatTotal } from '../lib/format'
import { gameName, type Game } from '../lib/games'
import { summarize } from '../lib/stats'
import { usePref } from '../lib/usePref'
import { titleOf } from '../lib/view'
import { Card, type CardActions } from './Card'
import { WeekChart } from './WeekChart'

const NEWEST = 8
const CONTINUE = 4
const TOP_GAMES = 6
const GAME_TILES = 10

export interface HomeActions {
  play: (id: string, playlist: string[]) => void
  favorite: (id: string) => void
  menu: (id: string, playlist: string[], event: MouseEvent) => void
  drag: (id: string) => void
  /** Opens the clips page with a filter. */
  show: (filter: { game?: string; favorites?: boolean }) => void
}

interface Props {
  clips: Clip[]
  media: MediaRecord
  metaOf: (id: string) => ClipMeta
  actions: HomeActions
}

function Stat({ label, value, note, onClick }: StatProps) {
  const content = (
    <>
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
      <span className="stat-label">{note}</span>
    </>
  )
  return onClick ? (
    <button className="stat" onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className="stat">{content}</div>
  )
}

interface StatProps {
  label: string
  value: string | number
  note: string
  onClick?: () => void
}

function Shelf({ clips, media, metaOf, actions }: Props) {
  const cards = useMemo<CardActions>(() => {
    const ids = clips.map((c) => c.id)
    return {
      click: (id) => actions.play(id, ids),
      select: () => {},
      favorite: actions.favorite,
      menu: (id, event) => actions.menu(id, ids, event),
      drag: actions.drag
    }
  }, [clips, actions])

  return (
    <div className="shelf">
      {clips.map((clip) => (
        <Card
          key={clip.id}
          clip={clip}
          media={media[clip.id]}
          date={formatDate(clip.mtime)}
          title={titleOf(clip, metaOf(clip.id))}
          game={gameName(clip.folder)}
          favorite={!!metaOf(clip.id).favorite}
          selected={false}
          selecting={false}
          actions={cards}
        />
      ))}
    </div>
  )
}

function GameTile({ game, onClick }: { game: Game; onClick: () => void }) {
  const [failed, setFailed] = useState(false)
  return (
    <button className="game-tile" onClick={onClick}>
      {!failed && (
        <img
          src={`clip://thumb/${game.latest.id}?v=${game.latest.mtime}`}
          alt=""
          draggable={false}
          onError={() => setFailed(true)}
        />
      )}
      <span className="game-tile-text">
        <strong>{game.name}</strong>
        <span>
          {game.count} {game.count === 1 ? 'Clip' : 'Clips'}
        </span>
      </span>
    </button>
  )
}

/** The dashboard: what is new, how much there is and which games it comes from. */
export function Home({ clips, media, metaOf, actions }: Props) {
  // One fixed "now" per visit keeps the numbers stable while looking at them.
  const [now] = useState(Date.now)
  const [allGames, setAllGames] = useState(false)
  const summary = useMemo(() => summarize(clips, media, now), [clips, media, now])
  // The library is sorted newest first.
  const newest = useMemo(() => clips.slice(0, NEWEST), [clips])
  const [resume] = usePref('resume')
  const started = resume ? clips.filter((c) => metaOf(c.id).position).slice(0, CONTINUE) : []
  const favorites = clips.filter((c) => metaOf(c.id).favorite).length
  const top = [...summary.games].sort((a, b) => b.count - a.count).slice(0, TOP_GAMES)
  const recent = [...summary.games].sort((a, b) => b.latest.mtime - a.latest.mtime)
  const thisWeek = summary.weeks.at(-1)!.count
  const pending = summary.clips - summary.measured
  const shelf = { media, metaOf, actions }

  return (
    <div className="home-body">
      <section className="stats" aria-label="Zusammenfassung">
        <Stat
          label="Clips"
          value={summary.clips}
          note={`${thisWeek} diese Woche`}
          onClick={() => actions.show({})}
        />
        <Stat label="Spiele" value={summary.games.length} note="mit Clips" />
        <Stat
          label="Gesamtlänge"
          value={formatTotal(summary.seconds)}
          note={pending ? `${pending} noch nicht erfasst` : 'Material'}
        />
        <Stat label="Speicher" value={formatSize(summary.bytes)} note="auf der Festplatte" />
        <Stat
          label="Favoriten"
          value={favorites}
          note="markierte Clips"
          onClick={() => actions.show({ favorites: true })}
        />
      </section>

      {started.length > 0 && (
        <section>
          <h2>Weiterschauen</h2>
          <Shelf clips={started} {...shelf} />
        </section>
      )}

      <section>
        <header className="section-head">
          <h2>Neueste Clips</h2>
          <button className="button" onClick={() => actions.show({})}>
            Alle anzeigen
          </button>
        </header>
        <Shelf clips={newest} {...shelf} />
      </section>

      <div className="home-columns">
        <section className="panel">
          <h2>Clips pro Woche</h2>
          <WeekChart weeks={summary.weeks} />
        </section>
        <section className="panel">
          <h2>Meiste Clips</h2>
          <ol className="top-games">
            {top.map((game) => (
              <li key={game.name}>
                <button onClick={() => actions.show({ game: game.name })}>
                  <span className="top-name">{game.name}</span>
                  <span className="top-count">{game.count}</span>
                  <span className="top-track">
                    <span style={{ width: `${(game.count / top[0].count) * 100}%` }} />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section>
        <header className="section-head">
          <h2>Deine Spiele</h2>
          {recent.length > GAME_TILES && (
            <button className="button" onClick={() => setAllGames(!allGames)}>
              {allGames ? 'Weniger zeigen' : `Alle ${recent.length} zeigen`}
            </button>
          )}
        </header>
        <div className="game-tiles">
          {(allGames ? recent : recent.slice(0, GAME_TILES)).map((game) => (
            <GameTile
              key={`${game.name} ${game.latest.id}`}
              game={game}
              onClick={() => actions.show({ game: game.name })}
            />
          ))}
        </div>
      </section>
    </div>
  )
}
