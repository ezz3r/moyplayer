import { useId, useRef, useState } from 'react'
import type { Game } from '../lib/games'
import { Icon } from './Icon'

interface Props {
  games: Game[]
  /** Selected game, empty for all. */
  value: string
  onChange: (game: string) => void
}

/** Dropdown with a search field to filter by game. Opening and closing is a native popover. */
export function GamePicker({ games, value, onChange }: Props) {
  const id = useId()
  const popover = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const matches = games.filter((game) => game.name.toLowerCase().includes(needle))

  const choose = (game: string): void => {
    popover.current!.hidePopover()
    onChange(game)
  }

  const option = (game: string, label: string, count?: number) => (
    <button
      key={game}
      className="picker-option"
      aria-current={value === game || undefined}
      onClick={() => choose(game)}
    >
      <span className="picker-label">{label}</span>
      {count !== undefined && <span className="muted">{count}</span>}
    </button>
  )

  return (
    <>
      <button
        ref={button}
        className="button picker-button"
        popoverTarget={id}
        aria-label={`Spiel: ${value || 'Alle Spiele'}`}
      >
        <span className="picker-label">{value || 'Alle Spiele'}</span>
        <Icon name="chevron" size={14} />
      </button>
      <div
        id={id}
        ref={popover}
        className="picker"
        popover="auto"
        role="dialog"
        aria-label="Nach Spiel filtern"
        onBeforeToggle={(event) => {
          if (event.newState !== 'open') return
          const box = button.current!.getBoundingClientRect()
          event.currentTarget.style.top = `${box.bottom + 6}px`
          event.currentTarget.style.right = `${window.innerWidth - box.right}px`
          setQuery('')
        }}
        onToggle={(event) => event.newState === 'open' && field.current!.focus()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && event.target === field.current) {
            event.preventDefault()
            if (!needle) choose('')
            else if (matches.length) choose(matches[0].name)
          }
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
          event.preventDefault()
          const stops = [...event.currentTarget.querySelectorAll<HTMLElement>('input, button')]
          const at = stops.indexOf(document.activeElement as HTMLElement)
          const step = event.key === 'ArrowDown' ? 1 : -1
          stops[(at + step + stops.length) % stops.length].focus()
        }}
      >
        <input
          ref={field}
          type="search"
          aria-label="Spiel suchen"
          placeholder="Spiel suchen"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="picker-list">
          {!needle && option('', 'Alle Spiele')}
          {matches.map((game) => option(game.name, game.name, game.count))}
          {!matches.length && <p className="muted">Kein Spiel gefunden</p>}
        </div>
      </div>
    </>
  )
}
