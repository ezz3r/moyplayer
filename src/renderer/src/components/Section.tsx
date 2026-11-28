import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

interface Props {
  icon: IconName
  title: string
  action?: ReactNode
  children: ReactNode
}

/** The box every dashboard card sits in. */
export function Section({ icon, title, action, children }: Props) {
  return (
    <section className="home-section">
      <header className="section-head">
        <h2>
          <Icon name={icon} /> {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  )
}
