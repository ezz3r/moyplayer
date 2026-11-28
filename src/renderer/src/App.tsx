import { useCallback, useMemo, useState } from 'react'
import { Grid } from './components/Grid'
import { Player } from './components/Player'
import { Sidebar } from './components/Sidebar'
import { useLibrary } from './lib/useLibrary'
import { filterClips, type View } from './lib/view'

export function App() {
  const { library, metaOf, updateMeta } = useLibrary()
  const [view, setView] = useState<View>('all')
  const clips = useMemo(() => filterClips(library?.clips ?? [], view), [library?.clips, view])
  // The playlist is fixed when the player opens, so it does not jump while watching.
  const [playing, setPlaying] = useState<{ id: string; playlist: string[] }>()

  const open = useCallback(
    (id: string) => setPlaying({ id, playlist: clips.map((c) => c.id) }),
    [clips]
  )

  const byId = useMemo(() => new Map(library?.clips.map((c) => [c.id, c])), [library?.clips])
  const current = playing && byId.get(playing.id)
  const playlist = playing?.playlist.filter((id) => byId.has(id)) ?? []
  const index = current ? playlist.indexOf(current.id) : -1
  const goTo = (id: string | undefined) =>
    id && index >= 0 ? () => setPlaying({ id, playlist }) : undefined

  const title = view === 'all' ? 'Alle Clips' : view.slice(7)

  return (
    <>
      <div className="app" inert={!!current}>
        <Sidebar clips={library?.clips ?? []} view={view} onView={setView} />
        <main>
          <header className="toolbar">
            <h1>{title}</h1>
            {library && <span className="muted">{clips.length} Clips</span>}
          </header>
          {library?.missing.map((folder) => (
            <div className="banner" role="alert" key={folder}>
              <span>
                Ordner nicht gefunden: <strong>{folder}</strong>
              </span>
              <button className="button" onClick={() => window.api.removeFolder(folder)}>
                Aus Liste entfernen
              </button>
            </div>
          ))}
          {!library ? (
            <div className="skeletons" aria-label="Clips werden geladen">
              {Array.from({ length: 12 }, (_, i) => (
                <div className="thumb loading" key={i} />
              ))}
            </div>
          ) : clips.length ? (
            <Grid clips={clips} media={library.media} byDay viewKey={view} onOpen={open} />
          ) : (
            <div className="empty">
              <h2>Noch keine Clips</h2>
              <p>
                Speichere mit OBS einen Clip in {library.folders.join(', ') || 'einen Ordner'}, er
                erscheint dann automatisch hier.
              </p>
              <button className="button primary" onClick={() => window.api.addFolder()}>
                Ordner hinzufügen
              </button>
            </div>
          )}
        </main>
      </div>
      {current && (
        <Player
          clip={current}
          media={library?.media[current.id]}
          meta={metaOf(current.id)}
          onMeta={updateMeta}
          position={`${index + 1} / ${playlist.length}`}
          onPrevious={goTo(playlist[index - 1])}
          onNext={goTo(playlist[index + 1])}
          onClose={() => setPlaying(undefined)}
        />
      )}
    </>
  )
}
