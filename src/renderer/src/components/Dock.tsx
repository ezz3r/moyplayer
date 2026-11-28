import { Icon, type IconName } from './Icon'

export type Page = 'home' | 'clips' | 'shuffle'

interface Props {
  page: Page
  onPage: (page: Page) => void
  onSettings: () => void
}

/** Floating bar at the bottom with the pages of the app. */
export function Dock({ page, onPage, onSettings }: Props) {
  const item = (icon: IconName, label: string, hint: string, run: () => void, active = false) => (
    <button
      className="dock-item"
      aria-current={active ? 'page' : undefined}
      title={`${label} (${hint})`}
      onClick={run}
    >
      <Icon name={icon} size={22} />
      <span>{label}</span>
    </button>
  )

  return (
    <aside className="dock">
      <nav>
        {item('home', 'Home', 'Strg+1', () => onPage('home'), page === 'home')}
        {item('film', 'Clips', 'Strg+2', () => onPage('clips'), page === 'clips')}
        {item('shuffle', 'Zufall', 'Strg+3', () => onPage('shuffle'), page === 'shuffle')}
      </nav>
      {item('settings', 'Einstellungen', 'Strg+Komma', onSettings)}
    </aside>
  )
}
