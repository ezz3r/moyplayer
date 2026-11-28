import { useMemo } from 'react'
import type { Clip, ClipMeta } from '../../../shared/types'
import type { View } from '../lib/view'
import { Icon, type IconName } from './Icon'

interface Props {
  clips: Clip[]
  metaOf: (id: string) => ClipMeta
  view: View
  onView: (view: View) => void
  onSettings: () => void
}

function countNames(names: string[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const name of names) if (name) counts.set(name, (counts.get(name) ?? 0) + 1)
  return [...counts].sort(([a], [b]) => a.localeCompare(b, 'de'))
}

export function Sidebar({ clips, metaOf, view, onView, onSettings }: Props) {
  const folders = useMemo(() => countNames(clips.map((c) => c.folder)), [clips])
  const tags = useMemo(
    () => countNames(clips.flatMap((c) => metaOf(c.id).tags ?? [])),
    [clips, metaOf]
  )
  const favorites = clips.filter((c) => metaOf(c.id).favorite).length

  const item = (target: View, icon: IconName, label: string, count: number) => (
    <button
      key={target}
      className="nav-item"
      aria-current={view === target ? 'page' : undefined}
      onClick={() => onView(target)}
    >
      <Icon name={icon} />
      <span className="nav-label">{label}</span>
      <span className="nav-count">{count}</span>
    </button>
  )

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">
          <Icon name="play" size={14} />
        </span>
        MoyPlayer
      </div>
      <nav>
        {item('all', 'film', 'Alle Clips', clips.length)}
        {item('favorites', 'star', 'Favoriten', favorites)}
        {folders.length > 0 && <h3>Spiele und Ordner</h3>}
        {folders.map(([name, count]) => item(`folder:${name}`, 'folder', name, count))}
        {tags.length > 0 && <h3>Tags</h3>}
        {tags.map(([name, count]) => item(`tag:${name}`, 'tag', name, count))}
      </nav>
      <button className="button" onClick={onSettings}>
        <Icon name="settings" /> Einstellungen
      </button>
    </aside>
  )
}
