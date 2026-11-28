import { useLayoutEffect, useRef } from 'react'
import { Icon, type IconName } from './Icon'

export interface MenuItem {
  icon: IconName
  label: string
  run: () => void
  danger?: boolean
}

interface Props {
  x: number
  y: number
  items: MenuItem[]
  onClose: () => void
}

/** Popover at the pointer. Escape and clicks outside close it (native popover behaviour). */
export function ContextMenu({ x, y, items, onClose }: Props) {
  const menu = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = menu.current!
    element.showPopover()
    const { width, height } = element.getBoundingClientRect()
    element.style.left = `${Math.min(x, window.innerWidth - width - 8)}px`
    element.style.top = `${Math.min(y, window.innerHeight - height - 8)}px`
    element.querySelector('button')?.focus()
  }, [x, y])

  return (
    <div
      className="menu"
      popover="auto"
      ref={menu}
      role="menu"
      onToggle={(event) => event.newState === 'closed' && onClose()}
      onKeyDown={(event) => {
        const buttons = [...event.currentTarget.querySelectorAll('button')]
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
        const targets: Record<string, number> = {
          ArrowDown: (at + 1) % buttons.length,
          ArrowUp: (at - 1 + buttons.length) % buttons.length,
          Home: 0,
          End: buttons.length - 1
        }
        if (!(event.key in targets)) return
        event.preventDefault()
        buttons[targets[event.key]].focus()
      }}
    >
      {items.map((item) => (
        <button
          key={item.label}
          role="menuitem"
          className={item.danger ? 'danger' : undefined}
          onClick={() => {
            onClose()
            item.run()
          }}
        >
          <Icon name={item.icon} size={16} /> {item.label}
        </button>
      ))}
    </div>
  )
}
