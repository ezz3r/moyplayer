import { useState, type MouseEvent, type ReactNode } from 'react'
import { SIZES, WIDGETS, type Widget, type WidgetId } from '../lib/dashboard'
import { Icon } from './Icon'

/** Marks a drag as one of a card, not of a clip or a file. */
const TYPE = 'application/x-moyplayer-widget'

interface Props {
  widget: Widget
  editing: boolean
  first: boolean
  last: boolean
  onChange: (change: Partial<Widget>) => void
  onStep: (step: 1 | -1) => void
  /** Another card was dropped on this one. */
  onDrop: (dragged: WidgetId) => void
  /** null: the card has nothing to show right now. */
  children: ReactNode
}

/** The place of one card in the dashboard, with the tools to arrange it. */
export function DashboardWidget(props: Props) {
  const { widget, editing, first, last, onChange, onStep, onDrop, children } = props
  const [over, setOver] = useState(false)
  const { title } = WIDGETS[widget.id]

  // Moving the card moves its buttons in the page, which would drop the keyboard focus.
  const step = (event: MouseEvent<HTMLButtonElement>, direction: 1 | -1): void => {
    const button = event.currentTarget
    onStep(direction)
    requestAnimationFrame(() => button.focus())
  }

  return (
    <div
      className="widget"
      data-widget={widget.id}
      data-size={widget.size}
      data-editing={editing || undefined}
      data-over={(editing && over) || undefined}
      draggable={editing}
      onDragStart={(event) => editing && event.dataTransfer.setData(TYPE, widget.id)}
      onDragOver={(event) => {
        if (!editing || !event.dataTransfer.types.includes(TYPE)) return
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(false)
      }}
      onDrop={(event) => {
        const dragged = event.dataTransfer.getData(TYPE) as WidgetId
        setOver(false)
        if (!editing || !dragged) return
        event.preventDefault()
        onDrop(dragged)
      }}
    >
      {editing && (
        <div className="widget-tools" role="toolbar" aria-label={title}>
          <strong>{title}</strong>
          <button
            className="control"
            aria-label={`${title} nach vorne`}
            title="Nach vorne"
            disabled={first}
            onClick={(event) => step(event, -1)}
          >
            <Icon name="frameBack" />
          </button>
          <button
            className="control"
            aria-label={`${title} nach hinten`}
            title="Nach hinten"
            disabled={last}
            onClick={(event) => step(event, 1)}
          >
            <Icon name="frameForward" />
          </button>
          <span className="segmented" role="group" aria-label="Breite">
            {SIZES.map(({ size, label, hint }) => (
              <button
                key={size}
                title={hint}
                aria-label={hint}
                aria-pressed={widget.size === size}
                onClick={() => onChange({ size })}
              >
                {label}
              </button>
            ))}
          </span>
          <button
            className="control"
            aria-label={`${title} entfernen`}
            title="Entfernen"
            onClick={() => onChange({ hidden: true })}
          >
            <Icon name="close" />
          </button>
        </div>
      )}
      <div className="widget-body" inert={editing}>
        {children ?? (
          <p className="widget-empty muted">Erscheint, sobald es etwas zu zeigen gibt.</p>
        )}
      </div>
    </div>
  )
}
