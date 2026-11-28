import { Icon, type IconName } from './Icon'

export type Page = 'home' | 'clips'

interface Props {
  page: Page
  onPage: (page: Page) => void
  onSettings: () => void
}

/** Narrow icon rail with the pages of the app. */
export function Sidebar({ page, onPage, onSettings }: Props) {
  const item = (icon: IconName, label: string, hint: string, run: () => void, active = false) => (
    <button
      className="rail-item"
      aria-current={active ? 'page' : undefined}
      title={`${label} (${hint})`}
      onClick={run}
    >
      <Icon name={icon} size={22} />
      <span>{label}</span>
    </button>
  )

  return (
    <aside className="sidebar">
      <div className="sidebar-bar" />
      <nav>
        {item('home', 'Home', 'Strg+1', () => onPage('home'), page === 'home')}
        {item('film', 'Clips', 'Strg+2', () => onPage('clips'), page === 'clips')}
      </nav>
      {item('settings', 'Einstellungen', 'Strg+Komma', onSettings)}
    </aside>
  )
}
