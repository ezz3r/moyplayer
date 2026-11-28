import {
  useCallback,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState
} from 'react'
import type { Section } from '../../shared/section'
import type { Clip } from '../../shared/types'
import type { CardActions } from './components/Card'
import { ContextMenu, type MenuItem } from './components/ContextMenu'
import { DeleteDialog, EditDialog } from './components/Dialogs'
import { GamePicker } from './components/GamePicker'
import { Grid } from './components/Grid'
import { Home, type HomeActions } from './components/Home'
import { Icon } from './components/Icon'
import { Player } from './components/Player'
import { SettingsDialog } from './components/Settings'
import { Shuffle } from './components/Shuffle'
import { Dock, type Page } from './components/Dock'
import { listGames } from './lib/games'
import { shuffle } from './lib/playback'
import { useLibrary } from './lib/useLibrary'
import { ACCENTS } from './lib/prefs'
import { readPref, usePref } from './lib/usePref'
import { useToast } from './lib/useToast'
import { EVERYTHING, filterClips, select, SORTS, titleOf, type Mix, type Sort } from './lib/view'

export function App() {
  const { library, metaOf, updateMeta, markSeen } = useLibrary()
  const [page, setPage] = useState<Page>(() => readPref('startPage') as Page)
  const [game, setGame] = useState('')
  const [favorites, setFavorites] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = usePref('sort')
  const [groupByDay] = usePref('groupByDay')
  const [accent] = usePref('accent')
  const order = sort as Sort
  const search = useDeferredValue(query)
  const clips = useMemo(
    () =>
      filterClips(library?.clips ?? [], {
        game,
        favorites,
        query: search,
        sort: order,
        metaOf,
        media: library?.media ?? {}
      }),
    [library?.clips, library?.media, game, favorites, search, order, metaOf]
  )

  // The playlist is fixed when the player opens, so it does not jump while watching.
  const [playing, setPlaying] = useState<{
    id: string
    playlist: string[]
    autostart?: boolean
    /** Random mode: the playlist is shuffled and starts over after its end. */
    shuffle?: boolean
  }>()
  const [mix, setMix] = useState<Mix>(EVERYTHING)
  // Arranging the cards of the home page.
  const [customizing, setCustomizing] = useState(false)
  const [selection, setSelection] = useState<string[]>([])
  const [anchor, setAnchor] = useState<string>()
  const [menu, setMenu] = useState<{ ids: string[]; playlist: string[]; x: number; y: number }>()
  const [editing, setEditing] = useState<string>()
  const [deleting, setDeleting] = useState<string[]>()
  const [settings, setSettings] = useState(false)
  const [toast, setToast] = useToast()
  const searchField = useRef<HTMLInputElement>(null)

  const byId = useMemo(() => new Map(library?.clips.map((c) => [c.id, c])), [library?.clips])
  // Only clips that are visible count as selected, so nothing hidden gets deleted.
  const selected = useMemo(() => {
    const wanted = new Set(selection)
    return new Set(clips.filter((c) => wanted.has(c.id)).map((c) => c.id))
  }, [clips, selection])
  const games = useMemo(() => listGames(library?.clips ?? []), [library?.clips])
  const current = playing && byId.get(playing.id)
  const playlist = playing?.playlist.filter((id) => byId.has(id)) ?? []
  const index = current ? playlist.indexOf(current.id) : -1
  const neighbour = (step: 1 | -1): string | undefined => {
    if (!playing?.shuffle) return playlist[index + step]
    if (playlist.length < 2) return undefined
    return playlist[(index + step + playlist.length) % playlist.length]
  }
  const goTo = (step: 1 | -1, autostart = !!playing?.shuffle) => {
    const id = neighbour(step)
    return id && index >= 0 ? () => setPlaying({ ...playing!, id, playlist, autostart }) : undefined
  }

  const shownId = current?.id
  useEffect(() => {
    if (shownId && !metaOf(shownId).seen) updateMeta(shownId, { seen: true })
  }, [shownId, metaOf, updateMeta])

  // Changing a filter ends the selection, so it never refers to clips that left the screen.
  const filter = (next: { game?: string; favorites?: boolean }): void => {
    if (next.game !== undefined) setGame(next.game)
    if (next.favorites !== undefined) setFavorites(next.favorites)
    setSelection([])
  }

  const showPage = (next: Page): void => {
    setPage(next)
    setSelection([])
    setCustomizing(false)
  }

  const toggleFavorite = useCallback(
    (ids: string[]) => {
      const favorite = !ids.every((id) => metaOf(id).favorite)
      ids.forEach((id) => updateMeta(id, { favorite }))
    },
    [metaOf, updateMeta]
  )

  async function copyFiles(ids: string[]): Promise<void> {
    const ok = await window.api.copyFiles(ids)
    setToast(
      ok
        ? 'Kopiert. Mit Strg+V zum Beispiel in Discord einfügen.'
        : 'Kopieren ist fehlgeschlagen. Ziehe den Clip stattdessen ins Zielfenster.'
    )
  }

  const [exporting, setExporting] = useState(0)

  async function exportClip(id: string, section?: Section): Promise<void> {
    const maxMb = readPref('exportMaxMb')
    setToast('')
    setExporting((count) => count + 1)
    const result = await window.api.exportClip(id, maxMb, section)
    setExporting((count) => count - 1)
    setToast(
      {
        copied: 'Kopiert. Mit Strg+V einfügen.',
        'too-long': `Zu lang für ${maxMb} MB. Kürze den Clip oder erhöhe das Limit.`,
        failed: 'Export to clipboard ist fehlgeschlagen.'
      }[result]
    )
  }

  async function copyPaths(ids: string[]): Promise<void> {
    await window.api.copyPaths(ids)
    setToast('Pfad kopiert.')
  }

  async function trimClip(id: string, section: Section): Promise<void> {
    const name = await window.api.trimClip(id, section)
    setToast(name ? `Als neuer Clip gespeichert: ${name}` : 'Schneiden ist fehlgeschlagen.')
  }

  async function remove(ids: string[]): Promise<void> {
    if (current && ids.includes(current.id)) {
      const rest = playlist.filter((id) => id === current.id || !ids.includes(id))
      const at = rest.indexOf(current.id)
      const next = rest[at + 1] ?? rest[at - 1]
      const left = rest.filter((id) => id !== current.id)
      setPlaying(
        next ? { ...playing!, id: next, playlist: left, autostart: !!playing!.shuffle } : undefined
      )
      // Lets the video element release the file before it is moved.
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
    setSelection([])
    const failed = await window.api.trash(ids)
    if (failed.length) setToast(`Nicht gelöscht: ${failed.join(', ')}. Ist die Datei geöffnet?`)
  }

  const requestDelete = (ids: string[]): void => {
    if (readPref('confirmDelete')) setDeleting(ids)
    else remove(ids)
  }

  const actions: CardActions = useMemo(() => {
    const ids = clips.map((c) => c.id)
    const change = (id: string, range: boolean): void => {
      setSelection((old) => select(old, ids, id, anchor, range))
      setAnchor(id)
    }
    return {
      click: (id, event) => {
        if (event.ctrlKey || event.shiftKey || selected.size) change(id, event.shiftKey)
        else setPlaying({ id, playlist: ids })
      },
      select: change,
      favorite: (id) => toggleFavorite([id]),
      menu: (id, event) =>
        setMenu({
          ids: selected.has(id) ? [...selected] : [id],
          playlist: ids,
          x: event.clientX,
          y: event.clientY
        }),
      drag: (id) => window.api.startDrag(selected.has(id) ? [...selected] : [id])
    }
  }, [clips, anchor, selected, toggleFavorite])

  const homeActions: HomeActions = useMemo(
    () => ({
      play: (id, playlist) => setPlaying({ id, playlist }),
      menu: (id, playlist, event) =>
        setMenu({ ids: [id], playlist, x: event.clientX, y: event.clientY }),
      drag: (id) => window.api.startDrag([id]),
      markSeen,
      show: (next) => {
        setGame(next.game ?? '')
        setFavorites(next.favorites ?? false)
        setQuery('')
        setSelection([])
        setCustomizing(false)
        setPage('clips')
      }
    }),
    [markSeen]
  )

  const startShuffle = (pool: string[]): void => {
    const ids = shuffle(pool)
    if (ids.length) setPlaying({ id: ids[0], playlist: ids, shuffle: true, autostart: true })
  }

  const menuItems = (ids: string[], playlist = clips.map((c) => c.id)): MenuItem[] => {
    const single = ids.length === 1 ? ids[0] : undefined
    const items: (MenuItem | false)[] = [
      !!single && {
        icon: 'play',
        label: 'Abspielen',
        run: () => setPlaying({ id: single, playlist })
      },
      {
        icon: 'star',
        label: ids.every((id) => metaOf(id).favorite)
          ? 'Aus Favoriten entfernen'
          : 'Zu Favoriten hinzufügen',
        run: () => toggleFavorite(ids)
      },
      !!single && { icon: 'edit', label: 'Titel und Tags', run: () => setEditing(single) },
      !!single && { icon: 'export', label: 'Export to clipboard', run: () => exportClip(single) },
      { icon: 'copy', label: 'Datei kopieren', run: () => copyFiles(ids) },
      { icon: 'link', label: 'Pfad kopieren', run: () => copyPaths(ids) },
      !!single && {
        icon: 'folder',
        label: 'Im Explorer zeigen',
        run: () => window.api.showInFolder(single)
      },
      { icon: 'trash', label: 'Löschen', run: () => requestDelete(ids), danger: true }
    ]
    return items.filter((item) => item !== false)
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (current || document.querySelector('dialog[open], :popover-open')) return
    const typing = event.target instanceof HTMLInputElement
    if (event.ctrlKey && event.key.toLowerCase() === 'f') {
      event.preventDefault()
      showPage('clips')
      // The search field comes back with the next frame if a selection had replaced it.
      requestAnimationFrame(() => searchField.current?.focus())
    } else if (event.ctrlKey && (event.key === '1' || event.key === '2')) {
      event.preventDefault()
      showPage(event.key === '1' ? 'home' : 'clips')
    } else if (event.ctrlKey && event.key === '3') {
      event.preventDefault()
      showPage('shuffle')
    } else if (event.ctrlKey && event.key === ',') {
      event.preventDefault()
      setSettings(true)
    } else if (event.key === 'Escape') {
      if (typing) setQuery('')
      setSelection([])
      setCustomizing(false)
    } else if (typing || page !== 'clips') return
    else if (event.ctrlKey && event.key.toLowerCase() === 'a') {
      event.preventDefault()
      setSelection(clips.map((c) => c.id))
    } else if (event.key === 'Delete' && selected.size) requestDelete([...selected])
  })

  useEffect(() => {
    const { color } = ACCENTS[accent as keyof typeof ACCENTS]
    document.documentElement.style.setProperty('--accent', color)
  }, [accent])

  useEffect(() => {
    const listener = (event: KeyboardEvent): void => onKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  const found = (ids: string[]): Clip[] => ids.flatMap((id) => byId.get(id) ?? [])
  const edited = editing ? byId.get(editing) : undefined

  return (
    <>
      <div className="app" inert={!!current}>
        <Dock page={page} onPage={showPage} onSettings={() => setSettings(true)} />
        <main>
          <header className="toolbar">
            {page !== 'clips' ? (
              <>
                <h1>{page === 'home' ? 'Home' : 'Zufall'}</h1>
                {page === 'home' && !!library?.clips.length && (
                  <>
                    <span className="spacer" />
                    <button
                      className={customizing ? 'button primary' : 'button'}
                      onClick={() => setCustomizing(!customizing)}
                    >
                      <Icon name={customizing ? 'check' : 'edit'} size={16} />
                      {customizing ? 'Fertig' : 'Anpassen'}
                    </button>
                  </>
                )}
              </>
            ) : selected.size > 0 ? (
              <div className="selection" role="toolbar" aria-label="Auswahl">
                <strong>{selected.size} ausgewählt</strong>
                <span className="spacer" />
                {menuItems([...selected]).map((item) => (
                  <button
                    key={item.label}
                    className={item.danger ? 'control danger' : 'control'}
                    aria-label={item.label}
                    title={item.label}
                    onClick={item.run}
                  >
                    <Icon name={item.icon} />
                  </button>
                ))}
                <button className="button" onClick={() => setSelection([])}>
                  Fertig
                </button>
              </div>
            ) : (
              <>
                <h1>Clips</h1>
                {library && (
                  <span className="muted">
                    {clips.length} {clips.length === 1 ? 'Clip' : 'Clips'}
                  </span>
                )}
                <span className="spacer" />
                <button
                  className="control"
                  aria-label="Nur Favoriten"
                  aria-pressed={favorites}
                  title="Nur Favoriten zeigen"
                  onClick={() => filter({ favorites: !favorites })}
                >
                  <Icon name="star" />
                </button>
                <GamePicker
                  games={games}
                  value={game ? [game] : []}
                  onChange={([next = '']) => filter({ game: next })}
                />
                <input
                  ref={searchField}
                  type="search"
                  aria-label="Clips suchen"
                  placeholder="Titel, Tags, Spiele"
                  title="Suchen (Strg+F)"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <select
                  aria-label="Sortierung"
                  value={order}
                  onChange={(event) => setSort(event.target.value)}
                >
                  {Object.entries(SORTS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </>
            )}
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
          ) : page === 'home' && library.clips.length ? (
            <div className={library.missing.length ? 'home' : 'home under'}>
              <Home
                clips={library.clips}
                media={library.media}
                metaOf={metaOf}
                actions={homeActions}
                editing={customizing}
              />
            </div>
          ) : page === 'shuffle' && library.clips.length ? (
            <div className={library.missing.length ? 'home' : 'home under'}>
              <Shuffle
                clips={library.clips}
                mix={mix}
                onChange={setMix}
                metaOf={metaOf}
                onStart={startShuffle}
              />
            </div>
          ) : page === 'clips' && clips.length ? (
            <Grid
              clips={clips}
              media={library.media}
              byDay={groupByDay && (order === 'newest' || order === 'oldest')}
              viewKey={`${game} ${favorites} ${search} ${order}`}
              metaOf={metaOf}
              selected={selected}
              actions={actions}
              underToolbar={!library.missing.length}
            />
          ) : library.clips.length ? (
            <div className="empty">
              <h2>Keine passenden Clips</h2>
              <p>
                {favorites && !search
                  ? 'Markiere Clips mit dem Stern, dann erscheinen sie hier.'
                  : 'Ändere die Suche oder den Filter.'}
              </p>
              {search && (game || favorites) ? (
                <button className="button" onClick={() => filter({ game: '', favorites: false })}>
                  In allen Clips suchen
                </button>
              ) : (
                <button
                  className="button"
                  onClick={() => {
                    setQuery('')
                    filter({ game: '', favorites: false })
                  }}
                >
                  {search ? 'Suche löschen' : 'Alle Clips zeigen'}
                </button>
              )}
            </div>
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
          title={titleOf(current, metaOf(current.id))}
          media={library?.media[current.id]}
          meta={metaOf(current.id)}
          onMeta={updateMeta}
          position={`${index + 1} / ${playlist.length}`}
          // Play and export already sit in the control bar.
          actions={menuItems([current.id]).filter(
            (item) => item.icon !== 'play' && item.icon !== 'export'
          )}
          onFavorite={() => toggleFavorite([current.id])}
          onEdit={() => setEditing(current.id)}
          onDelete={() => requestDelete([current.id])}
          onTrim={(section) => trimClip(current.id, section)}
          onExport={(section) => exportClip(current.id, section)}
          shuffle={!!playing?.shuffle}
          onPrevious={goTo(-1)}
          onNext={goTo(1)}
          onAutoNext={goTo(1, true)}
          autostart={!!playing?.autostart}
          onClose={() => setPlaying(undefined)}
        />
      )}
      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={menuItems(menu.ids, menu.playlist)}
          onClose={() => setMenu(undefined)}
        />
      )}
      {edited && (
        <EditDialog
          key={edited.id}
          clip={edited}
          meta={metaOf(edited.id)}
          onSave={(patch) => updateMeta(edited.id, patch)}
          onClose={() => setEditing(undefined)}
        />
      )}
      {deleting && (
        <DeleteDialog
          names={found(deleting).map((c) => titleOf(c, metaOf(c.id)))}
          onConfirm={() => remove(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
      {settings && library && (
        <SettingsDialog
          folders={library.folders}
          missing={library.missing}
          clips={library.clips}
          onClose={() => setSettings(false)}
        />
      )}
      <div className="toast" role="status">
        {toast || (exporting > 0 && 'Clip wird für die Zwischenablage exportiert …')}
      </div>
    </>
  )
}
