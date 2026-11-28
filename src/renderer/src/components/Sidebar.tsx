import { Icon, type IconName } from './Icon'

export type Page = 'home' | 'clips'

interface Props {
  page: Page
  onPage: (page: Page) => void
  onSettings: () => void
  /** Starts the random mode, missing while there are no clips. */
  onShuffle: (() => void) | undefined
}

/** Short icon rail with the pages of the app, centred beside the content. */
export function Sidebar({ page, onPage, onSettings, onShuffle }: Props) {
  const item = (
    icon: IconName,
    label: string,
    hint: string,
    run: (() => void) | undefined,
    active = false
  ) => (
    <button
      className="rail-item"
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
    <aside className="sidebar">
      <nav>
        {item('home', 'Home', 'Strg+1', () => onPage('home'), page === 'home')}
        {item('film', 'Clips', 'Strg+2', () => onPage('clips'), page === 'clips')}
        {item('shuffle', 'Zufall', 'Strg+3', onShuffle)}
      </nav>
      {item('settings', 'Einstellungen', 'Strg+Komma', onSettings)}
    </aside>
  )
}
