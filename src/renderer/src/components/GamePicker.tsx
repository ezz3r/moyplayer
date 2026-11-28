import { useId, useRef, useState } from 'react'
import type { Game } from '../lib/games'
import { Icon } from './Icon'

interface Props {
  games: Game[]
  /** Selected games, empty for all. */
  value: string[]
  onChange: (games: string[]) => void
  /** Several games can be chosen, and the list stays open meanwhile. */
  multiple?: boolean
}

/** Dropdown with a search field to filter by game. Opening and closing is a native popover. */
export function GamePicker({ games, value, onChange, multiple }: Props) {
  const id = useId()
  const popover = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const matches = games.filter((game) => game.name.toLowerCase().includes(needle))

  const label = value.length > 1 ? `${value.length} Spiele` : (value[0] ?? 'Alle Spiele')

  // An empty game stands for all games.
  const choose = (game: string): void => {
    if (!multiple) {
      popover.current!.hidePopover()
      onChange(game ? [game] : [])
    } else if (!game) onChange([])
    else if (value.includes(game)) onChange(value.filter((other) => other !== game))
    else onChange([...value, game])
  }

  const option = (game: string, text: string, count?: number) => {
    const chosen = game ? value.includes(game) : !value.length
    return (
      <button
        key={game}
        className="picker-option"
        aria-current={(!multiple && chosen) || undefined}
        aria-pressed={multiple ? chosen : undefined}
        onClick={() => choose(game)}
      >
        {multiple && (
          <span className="picker-check">{chosen && <Icon name="check" size={14} />}</span>
        )}
        <span className="picker-label">{text}</span>
        {count !== undefined && <span className="muted">{count}</span>}
      </button>
    )
  }

  return (
    <>
      <button
        ref={button}
        className="button picker-button"
        popoverTarget={id}
        aria-label={`Spiel: ${label}`}
      >
        <span className="picker-label">{label}</span>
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
          const { style } = event.currentTarget
          // Opens downwards, or upwards where there is more room.
          const below = window.innerHeight - box.bottom
          const up = below < 300 && box.top > below
          style.top = up ? 'auto' : `${box.bottom + 6}px`
          style.bottom = up ? `${window.innerHeight - box.top + 6}px` : 'auto'
          style.maxHeight = `${Math.min(420, (up ? box.top : below) - 14)}px`
          style.right = `${window.innerWidth - box.right}px`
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
