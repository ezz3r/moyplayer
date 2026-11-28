import { useMemo, useState, type MouseEvent } from 'react'
import type { Clip, ClipMeta, MediaRecord } from '../../../shared/types'
import { formatDate, formatSize, formatTotal } from '../lib/format'
import { gameName, type Game } from '../lib/games'
import { summarize } from '../lib/stats'
import { usePref } from '../lib/usePref'
import { isUnseen, titleOf } from '../lib/view'
import { Card, type CardActions } from './Card'
import { Icon } from './Icon'
import { WeekChart } from './WeekChart'

const NEWEST = 6
const ROW = 3
const TOP_GAMES = 6

export interface HomeActions {
  play: (id: string, playlist: string[]) => void
  favorite: (id: string) => void
  menu: (id: string, playlist: string[], event: MouseEvent) => void
  drag: (id: string) => void
  markSeen: (ids: string[]) => void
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

function Shelf({ clips, media, metaOf, actions, single }: Props & { single?: boolean }) {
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
    <div className={single ? 'shelf single' : 'shelf'}>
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

interface GameRowProps {
  game: Game
  /** Clip count of the biggest game, the full length of the bar. */
  max: number
  onClick: () => void
}

function GameRow({ game, max, onClick }: GameRowProps) {
  const [failed, setFailed] = useState(false)
  return (
    <li>
      <button onClick={onClick}>
        <span className="game-cover">
          {!failed && (
            <img
              src={`clip://thumb/${game.latest.id}?v=${game.latest.mtime}`}
              alt=""
              draggable={false}
              onError={() => setFailed(true)}
            />
          )}
        </span>
        <span className="top-name">{game.name}</span>
        <span className="top-count">{game.count}</span>
        <span className="top-track">
          <span style={{ width: `${(game.count / max) * 100}%` }} />
        </span>
      </button>
    </li>
  )
}

/** The dashboard: clips on the left, numbers and games on the right. */
export function Home({ clips, media, metaOf, actions }: Props) {
  // One fixed "now" per visit keeps the numbers stable while looking at them.
  const [now] = useState(Date.now)
  const [allGames, setAllGames] = useState(false)
  const summary = useMemo(() => summarize(clips, media, now), [clips, media, now])
  const [resume] = usePref('resume')
  // The library is sorted newest first.
  const unseen = clips.filter((c) => isUnseen(metaOf(c.id)))
  const fresh = unseen.slice(0, ROW)
  const started = resume ? clips.filter((c) => metaOf(c.id).position).slice(0, ROW) : []
  const newest = clips.filter((c) => !fresh.includes(c)).slice(0, NEWEST)
  const favorites = clips.filter((c) => metaOf(c.id).favorite)
  const games = [...summary.games].sort((a, b) => b.count - a.count)
  const thisWeek = summary.weeks.at(-1)!.count
  const pending = summary.clips - summary.measured
  const shelf = { media, metaOf, actions }

  return (
    <div className="home-body">
      <div className="home-main">
        {unseen.length > 0 && (
          <section>
            <header className="section-head">
              <h2>Ungesehen ({unseen.length})</h2>
              <div className="button-row">
                <button
                  className="button primary"
                  title="Alle ungesehenen Clips nacheinander, der älteste zuerst"
                  onClick={() => {
                    const ids = unseen.map((c) => c.id).reverse()
                    actions.play(ids[0], ids)
                  }}
                >
                  <Icon name="play" size={16} /> Durchsehen
                </button>
                <button
                  className="button"
                  onClick={() => actions.markSeen(unseen.map((c) => c.id))}
                >
                  Alle als gesehen markieren
                </button>
              </div>
            </header>
            <Shelf clips={fresh} {...shelf} single />
          </section>
        )}

        {started.length > 0 && (
          <section>
            <header className="section-head">
              <h2>Weiterschauen</h2>
            </header>
            <Shelf clips={started} {...shelf} single />
          </section>
        )}

        {newest.length > 0 && (
          <section>
            <header className="section-head">
              <h2>Neueste Clips</h2>
              <button className="button" onClick={() => actions.show({})}>
                Alle anzeigen
              </button>
            </header>
            <Shelf clips={newest} {...shelf} />
          </section>
        )}

        {favorites.length > 0 && (
          <section>
            <header className="section-head">
              <h2>Favoriten</h2>
              <button className="button" onClick={() => actions.show({ favorites: true })}>
                Alle anzeigen
              </button>
            </header>
            <Shelf clips={favorites.slice(0, ROW)} {...shelf} single />
          </section>
        )}
      </div>

      <div className="home-side">
        <section className="stats" aria-label="Zusammenfassung">
          <Stat
            label="Clips"
            value={summary.clips}
            note={`${thisWeek} diese Woche`}
            onClick={() => actions.show({})}
          />
          <Stat label="Speicher" value={formatSize(summary.bytes)} note="belegt" />
          <Stat
            label="Gesamtlänge"
            value={formatTotal(summary.seconds)}
            note={pending ? `${pending} noch nicht erfasst` : 'Material'}
          />
          <Stat
            label="Favoriten"
            value={favorites.length}
            note="markierte Clips"
            onClick={() => actions.show({ favorites: true })}
          />
        </section>

        <section className="panel">
          <h2>Clips pro Woche</h2>
          <WeekChart weeks={summary.weeks} />
        </section>

        <section className="panel">
          <h2>Spiele ({games.length})</h2>
          <ol className="top-games">
            {(allGames ? games : games.slice(0, TOP_GAMES)).map((game) => (
              <GameRow
                key={`${game.name} ${game.latest.id}`}
                game={game}
                max={games[0].count}
                onClick={() => actions.show({ game: game.name })}
              />
            ))}
          </ol>
          {games.length > TOP_GAMES && (
            <button className="button" onClick={() => setAllGames(!allGames)}>
              {allGames ? 'Weniger zeigen' : `Alle ${games.length} zeigen`}
            </button>
          )}
        </section>
      </div>
    </div>
  )
}
