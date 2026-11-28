import { useMemo } from 'react'
import type { Clip } from '../../../shared/types'
import type { View } from '../lib/view'
import { Icon, type IconName } from './Icon'

interface Props {
  clips: Clip[]
  view: View
  onView: (view: View) => void
}

export function Sidebar({ clips, view, onView }: Props) {
  const folders = useMemo(() => {
    const counts = new Map<string, number>()
    for (const clip of clips) {
      if (clip.folder) counts.set(clip.folder, (counts.get(clip.folder) ?? 0) + 1)
    }
    return [...counts].sort(([a], [b]) => a.localeCompare(b, 'de'))
  }, [clips])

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
        {folders.length > 0 && <h3>Spiele und Ordner</h3>}
        {folders.map(([name, count]) => item(`folder:${name}`, 'folder', name, count))}
      </nav>
      <button className="button" onClick={() => window.api.addFolder()}>
        <Icon name="plus" /> Ordner hinzufügen
      </button>
    </aside>
  )
}
