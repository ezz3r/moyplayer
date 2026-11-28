import { Icon, type IconName } from './Icon'

export type Page = 'home' | 'clips'

interface Props {
  page: Page
  onPage: (page: Page) => void
  onSettings: () => void
  /** Starts the random mode, missing while there are no clips. */
  onShuffle: (() => void) | undefined
}

/** Floating bar at the bottom with the pages of the app. */
export function Dock({ page, onPage, onSettings, onShuffle }: Props) {
  const item = (
    icon: IconName,
    label: string,
    hint: string,
    run: (() => void) | undefined,
    active = false
  ) => (
    <button
      className="dock-item"
      aria-current={active ? 'page' : undefined}
      title={`${label} (${hint})`}
      disabled={!run}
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
        {item('shuffle', 'Zufall', 'Strg+3', onShuffle)}
      </nav>
      {item('settings', 'Einstellungen', 'Strg+Komma', onSettings)}
    </aside>
  )
}
