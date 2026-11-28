import { useState } from 'react'
import type { Clip } from '../../../shared/types'
import { formatDate } from '../lib/format'
import { gameName } from '../lib/games'
import { daysBetween } from '../lib/stats'
import { Cover } from './Cover'
import { Icon } from './Icon'
import { Section } from './Section'

interface Props {
  /** The clips to choose from, at least one. */
  clips: Clip[]
  now: number
  onPlay: (id: string) => void
}

/** A look back: one older clip, picked by chance. */
export function Memory({ clips, now, onPlay }: Props) {
  const [seed] = useState(Math.random)
  const [chosen, setChosen] = useState<string>()
  const clip = clips.find((c) => c.id === chosen) ?? clips[Math.floor(seed * clips.length)]

  const another = (): void => {
    const others = clips.filter((c) => c.id !== clip.id)
    setChosen(others[Math.floor(Math.random() * others.length)].id)
  }

  return (
    <Section icon="shuffle" title="Rückblick">
      <button className="memory" aria-label="Rückblick abspielen" onClick={() => onPlay(clip.id)}>
        <Cover clip={clip} />
        <span className="memory-play">
          <Icon name="play" size={22} />
        </span>
      </button>
      <p className="memory-text">
        <strong>{gameName(clip.folder)}</strong>
        <span className="muted">
          {' '}
          vor {daysBetween(clip.mtime, now)} Tagen, am {formatDate(clip.mtime)}
        </span>
      </p>
      {clips.length > 1 && (
        <button className="button" onClick={another}>
          <Icon name="shuffle" size={16} /> Anderer Clip
        </button>
      )}
    </Section>
  )
}
