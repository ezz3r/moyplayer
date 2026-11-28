import { useState } from 'react'
import type { Clip } from '../../../shared/types'

function Picture({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  return failed ? null : <img src={src} alt="" draggable={false} onError={() => setFailed(true)} />
}

/** The poster of a clip, a plain box if it cannot be read. */
export function Cover({ clip }: { clip: Clip }) {
  const src = `clip://thumb/${clip.id}?v=${clip.mtime}`
  return (
    <span className="cover">
      {/* A new file version gets a new try. */}
      <Picture key={src} src={src} />
    </span>
  )
}
