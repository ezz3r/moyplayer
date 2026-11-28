import { useMemo, useState, type ReactNode } from 'react'
import type { Clip, ClipMeta, MediaRecord } from '../../../shared/types'
import { formatShortDate, formatSize, formatTotal } from '../lib/format'
import { type Game } from '../lib/games'
import { oldClips, summarize } from '../lib/stats'
import { usePref } from '../lib/usePref'
import { isUnseen } from '../lib/view'
import { BarChart } from './BarChart'
import { ClipList, type ClipListActions } from './ClipList'
import { Cover } from './Cover'
import { Icon, type IconName } from './Icon'
import { Insights } from './Insights'
import { Memory } from './Memory'

/** Most rows a list on this page has. */
const ROWS = 6
const TOP_GAMES = 6

/** What the list of games can be ranked by. */
const METRICS = [
  { key: 'count', label: 'Anzahl' },
  { key: 'bytes', label: 'Speicher' }
] as const

type Metric = (typeof METRICS)[number]['key']

export interface HomeActions extends ClipListActions {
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
  metric: Metric
  /** Value of the biggest game, the full length of the bar. */
  max: number
  onClick: () => void
}

function GameRow({ game, metric, max, onClick }: GameRowProps) {
  return (
    <li>
      <button onClick={onClick}>
        <Cover clip={game.latest} />
        <span className="top-name">{game.name}</span>
        <span className="top-count">
          {metric === 'count' ? game.count : formatSize(game.bytes)}
        </span>
        <span className="top-track">
          <span style={{ width: `${(game[metric] / max) * 100}%` }} />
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
  const [metric, setMetric] = useState<Metric>('count')
  const summary = useMemo(() => summarize(clips, media, now), [clips, media, now])
  const [resume] = usePref('resume')
  // The library is sorted newest first.
  const newest = clips.slice(0, ROWS)
  const started = resume ? clips.filter((c) => metaOf(c.id).position).slice(0, ROWS) : []
  const unseen = clips.filter((c) => isUnseen(metaOf(c.id)))
  // What the newest list already shows is not repeated.
  const fresh = unseen.filter((c) => !newest.includes(c)).slice(0, ROWS)
  const watched = (clip: Clip): number => {
    const duration = media[clip.id]?.duration
    return duration ? (metaOf(clip.id).position ?? 0) / duration : 0
  }
  const favorites = clips.filter((c) => metaOf(c.id).favorite)
  const games = [...summary.games].sort((a, b) => b[metric] - a[metric])
  const old = oldClips(clips, now)
  const playAll = (id: string): void =>
    actions.play(
      id,
      clips.map((c) => c.id)
    )
  const thisWeek = summary.weeks.at(-1)!.count
  const pending = summary.clips - summary.measured

  return (
    <div className="home-body">
      <div className="home-main">
        <div className="home-lists">
          <Section
            icon="film"
            title="Neueste Clips"
            action={
              <button className="button" onClick={() => actions.show({})}>
                Alle anzeigen
              </button>
            }
          >
            <ClipList clips={newest} actions={actions} />
          </Section>

          <Section icon="play" title="Weiterschauen">
            {started.length ? (
              <ClipList clips={started} actions={actions} progress={watched} />
            ) : (
              <p className="muted">Noch nichts angefangen.</p>
            )}
          </Section>

          <Section
            icon="eye"
            title={`Ungesehen (${unseen.length})`}
            action={
              unseen.length > 0 && (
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
                    title="Alle als gesehen markieren"
                    onClick={() => actions.markSeen(unseen.map((c) => c.id))}
                  >
                    Alle gesehen
                  </button>
                </div>
              )
            }
          >
            {fresh.length ? (
              <ClipList clips={fresh} actions={actions} />
            ) : (
              <p className="muted">
                {unseen.length
                  ? 'Alle ungesehenen Clips stehen bei den neuesten.'
                  : 'Du hast alles gesehen.'}
              </p>
            )}
          </Section>

          <Section
            icon="star"
            title="Favoriten"
            action={
              favorites.length > 0 && (
                <button className="button" onClick={() => actions.show({ favorites: true })}>
                  Alle anzeigen
                </button>
              )
            }
          >
            {favorites.length ? (
              <ClipList clips={favorites.slice(0, ROWS)} actions={actions} />
            ) : (
              <p className="muted">Noch keine Favoriten. Markiere Clips mit dem Stern.</p>
            )}
          </Section>
        </div>

        <Insights clips={clips} media={media} now={now} onPlay={playAll} />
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

        {old.length > 0 && <Memory clips={old} now={now} onPlay={playAll} />}

        <section className="panel">
          <h2>Clips pro Woche</h2>
          <BarChart
            caption="Clips pro Woche"
            bars={summary.weeks.map((week, i) => ({
              key: week.start,
              count: week.count,
              label: `Woche ab ${formatShortDate(week.start)}`,
              // Every third week and the current one, so the dates never collide.
              axis: (summary.weeks.length - 1 - i) % 3 === 0 ? formatShortDate(week.start) : ''
            }))}
          />
        </section>

        <section className="panel">
          <header className="panel-head">
            <h2>Spiele ({games.length})</h2>
            <span className="segmented" role="group" aria-label="Spiele sortieren nach">
              {METRICS.map(({ key, label }) => (
                <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>
                  {label}
                </button>
              ))}
            </span>
          </header>
          <ol className="top-games">
            {(allGames ? games : games.slice(0, TOP_GAMES)).map((game) => (
              <GameRow
                key={game.name}
                game={game}
                metric={metric}
                max={games[0][metric]}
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
