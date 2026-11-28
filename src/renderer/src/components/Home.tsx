import { useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import type { Clip, ClipMeta, MediaRecord } from '../../../shared/types'
import { formatDate, formatSize, formatTotal } from '../lib/format'
import { gameName, type Game } from '../lib/games'
import { summarize } from '../lib/stats'
import { usePref } from '../lib/usePref'
import { useWidth } from '../lib/useWidth'
import { columnsFor, isUnseen, titleOf } from '../lib/view'
import { Card, type CardActions } from './Card'
import { Icon, type IconName } from './Icon'
import { WeekChart } from './WeekChart'

/** Narrowest card, gap between cards and padding of a section, as in the styles. */
const MIN_CARD = 260
const GAP = 16
const SECTION_PADDING = 34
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

function Shelf({ clips, media, metaOf, actions, columns }: Props & { columns: number }) {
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
    <div className="shelf" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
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

interface SectionProps {
  icon: IconName
  title: string
  action?: ReactNode
  children: ReactNode
}

function Section({ icon, title, action, children }: SectionProps) {
  return (
    <section className="home-section">
      <header className="section-head">
        <h2>
          <Icon name={icon} /> {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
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
  const [main, width] = useWidth<HTMLDivElement>()
  const columns = columnsFor(width - SECTION_PADDING, MIN_CARD, GAP)
  // The library is sorted newest first.
  const newest = clips.slice(0, columns * 2)
  const started = resume ? clips.filter((c) => metaOf(c.id).position).slice(0, columns) : []
  const unseen = clips.filter((c) => isUnseen(metaOf(c.id)))
  // What is already shown at the top is not repeated further down.
  const fresh = unseen.filter((c) => !newest.includes(c)).slice(0, columns)
  const favorites = clips.filter((c) => metaOf(c.id).favorite)
  const games = [...summary.games].sort((a, b) => b.count - a.count)
  const thisWeek = summary.weeks.at(-1)!.count
  const pending = summary.clips - summary.measured
  const shelf = { media, metaOf, actions, columns }

  return (
    <div className="home-body">
      <div className="home-main" ref={main}>
        <Section
          icon="film"
          title="Neueste Clips"
          action={
            <button className="button" onClick={() => actions.show({})}>
              Alle anzeigen
            </button>
          }
        >
          <Shelf clips={newest} {...shelf} />
        </Section>

        {started.length > 0 && (
          <Section icon="play" title="Weiterschauen">
            <Shelf clips={started} {...shelf} />
          </Section>
        )}

        {unseen.length > 0 && (
          <Section
            icon="eye"
            title={`Ungesehen (${unseen.length})`}
            action={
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
            }
          >
            {fresh.length ? (
              <Shelf clips={fresh} {...shelf} />
            ) : (
              <p className="muted">Alle ungesehenen Clips stehen oben bei den neuesten.</p>
            )}
          </Section>
        )}

        {favorites.length > 0 && (
          <Section
            icon="star"
            title="Favoriten"
            action={
              <button className="button" onClick={() => actions.show({ favorites: true })}>
                Alle anzeigen
              </button>
            }
          >
            <Shelf clips={favorites.slice(0, columns)} {...shelf} />
          </Section>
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
