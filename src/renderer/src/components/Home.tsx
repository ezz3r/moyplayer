import { useMemo, useState, type ReactNode } from 'react'
import type { Clip, ClipMeta, MediaRecord } from '../../../shared/types'
import { DEFAULT_LAYOUT, type WidgetId } from '../lib/dashboard'
import { formatShortDate, formatSize, formatTotal } from '../lib/format'
import { type Game } from '../lib/games'
import { activity, ACTIVITY_WEEKS, oldClips, summarize, weekReport } from '../lib/stats'
import { useNow } from '../lib/useNow'
import { usePref } from '../lib/usePref'
import { isUnseen } from '../lib/view'
import { Activity } from './Activity'
import { BarChart } from './BarChart'
import { ClipList, type ClipListActions } from './ClipList'
import { Cover } from './Cover'
import { Greeting } from './Greeting'
import { Habits } from './Habits'
import { Icon } from './Icon'
import { Memory } from './Memory'
import { Section } from './Section'
import { WeekReport } from './WeekReport'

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

/** The dashboard: a grid of cards about the library. */
export function Home({ clips, media, metaOf, actions }: Props) {
  // Moves on every minute, so counts and "this week" stay true while the page is open.
  const now = useNow(60_000)
  const [allGames, setAllGames] = useState(false)
  const [metric, setMetric] = useState<Metric>('count')
  const summary = useMemo(() => summarize(clips, media, now), [clips, media, now])
  const [resume] = usePref('resume')
  // The library is sorted newest first.
  const newest = clips.slice(0, ROWS)
  const started = resume ? clips.filter((c) => metaOf(c.id).position).slice(0, ROWS) : []
  const unseen = clips.filter((c) => isUnseen(metaOf(c.id)))
  const watched = (clip: Clip): number => {
    const duration = media[clip.id]?.duration
    return duration ? (metaOf(clip.id).position ?? 0) / duration : 0
  }
  const favorites = clips.filter((c) => metaOf(c.id).favorite).length
  const games = [...summary.games].sort((a, b) => b[metric] - a[metric])
  const old = oldClips(clips, now)
  const playAll = (id: string): void =>
    actions.play(
      id,
      clips.map((c) => c.id)
    )
  const thisWeek = summary.weeks.at(-1)!.count
  const pending = summary.clips - summary.measured

  // null: the card has nothing to show right now.
  const cards: Record<WidgetId, ReactNode> = {
    greeting: <Greeting latest={clips[0]} onPlay={playAll} />,
    stats: (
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
          value={favorites}
          note="markierte Clips"
          onClick={() => actions.show({ favorites: true })}
        />
      </section>
    ),
    newest: (
      <Section
        icon="film"
        title="Neueste Clips"
        action={
          <button className="button" onClick={() => actions.show({})}>
            Alle
          </button>
        }
      >
        <ClipList clips={newest} actions={actions} />
      </Section>
    ),
    resume: (
      <Section icon="play" title="Weiterschauen">
        {started.length ? (
          <ClipList clips={started} actions={actions} progress={watched} />
        ) : (
          <p className="muted">Noch nichts angefangen.</p>
        )}
      </Section>
    ),
    unseen: unseen.length ? (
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
              title="Alle als gesehen markieren"
              onClick={() => actions.markSeen(unseen.map((c) => c.id))}
            >
              Alle gesehen
            </button>
          </div>
        }
      >
        <ClipList clips={unseen.slice(0, ROWS)} actions={actions} />
      </Section>
    ) : null,
    week: <WeekReport {...weekReport(clips, media, now)} />,
    memory: old.length ? <Memory clips={old} now={now} onPlay={playAll} /> : null,
    games: (
      <Section
        icon="gamepad"
        title={`Spiele (${games.length})`}
        action={
          <span className="segmented" role="group" aria-label="Spiele sortieren nach">
            {METRICS.map(({ key, label }) => (
              <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>
                {label}
              </button>
            ))}
          </span>
        }
      >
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
          <button className="button more" onClick={() => setAllGames(!allGames)}>
            {allGames ? 'Weniger zeigen' : `Alle ${games.length} zeigen`}
          </button>
        )}
      </Section>
    ),
    activity: (
      <Section
        icon="calendar"
        title="Aktivität"
        action={<span className="muted">{ACTIVITY_WEEKS} Wochen</span>}
      >
        <Activity days={activity(clips, now)} />
      </Section>
    ),
    habits: <Habits clips={clips} />,
    weekly: (
      <Section icon="chart" title="Clips pro Woche">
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
      </Section>
    )
  }

  return (
    <div className="dashboard">
      {DEFAULT_LAYOUT.map(
        ({ id, size }) =>
          cards[id] && (
            <div className="widget" key={id} data-size={size}>
              {cards[id]}
            </div>
          )
      )}
    </div>
  )
}
