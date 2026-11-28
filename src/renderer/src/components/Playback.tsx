import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { isSection, type Section } from '../../../shared/section'
import type { Clip, ClipMeta, MediaInfo } from '../../../shared/types'
import { formatDuration } from '../lib/format'
import { moveTrim, resumePosition, SPEEDS, stepSpeed } from '../lib/playback'
import { readPref, usePref } from '../lib/usePref'
import { Icon, type IconName } from './Icon'
import { SeekBar } from './SeekBar'

export interface PlaybackProps {
  clip: Clip
  media: MediaInfo | undefined
  meta: ClipMeta
  onMeta: (id: string, patch: ClipMeta) => void
  onPrevious: (() => void) | undefined
  onNext: (() => void) | undefined
  /** Like onNext, but the next clip starts playing even if clips normally open paused. */
  onAutoNext: (() => void) | undefined
  autostart: boolean
  onClose: () => void
  onFullscreen: () => void
  onFavorite: () => void
  onEdit: () => void
  onDelete: () => void
  onTrim: (section: Section) => Promise<void>
  /** Without a section the whole clip is exported. */
  onExport: (section?: Section) => void
}

interface ControlProps {
  icon: IconName
  label: string
  action: (() => void) | undefined
  pressed?: boolean
}

function Control({ icon, label, action, pressed }: ControlProps) {
  return (
    <button
      className="control"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      disabled={!action}
      onClick={action}
    >
      <Icon name={icon} size={20} />
    </button>
  )
}

/** Video and controls of one clip. Mounted once per clip. */
export function Playback(props: PlaybackProps) {
  const { clip, media, meta, onMeta, onPrevious, onNext, onClose, onFullscreen } = props
  const { onFavorite, onEdit, onDelete, onAutoNext, autostart, onTrim, onExport } = props
  const original = `clip://video/${clip.id}?v=${clip.mtime}`
  const video = useRef<HTMLVideoElement>(null)
  const [src, setSrc] = useState(original)
  const [problem, setProblem] = useState<'converting' | 'unplayable'>()
  const [playing, setPlaying] = useState(false)
  const [duration, setDuration] = useState(media?.duration ?? 0)
  // Set while cutting.
  const [section, setSection] = useState<Section>()
  const [saving, setSaving] = useState(false)
  const [volume, setVolume] = usePref('volume')
  const [muted, setMuted] = usePref('muted')
  const [loop, setLoop] = usePref('loop')
  const [autoNext, setAutoNext] = usePref('autoplayNext')
  const [skipSeconds] = usePref('skipSeconds')
  const [resume] = usePref('resume')
  const [speed, setSpeed] = useState(() => readPref('speed'))
  const [resumeAt] = useState(() => (readPref('resume') ? (meta.position ?? 0) : 0))
  const [autoStart] = useState(() => autostart || readPref('autoplay'))

  useEffect(() => {
    const element = video.current!
    element.volume = volume
    element.muted = muted
    element.loop = loop
    element.playbackRate = speed
  }, [volume, muted, loop, speed, src])

  const savePosition = (element: HTMLVideoElement): void => {
    if (!resume || !element.duration) return
    onMeta(clip.id, { position: resumePosition(element.currentTime, element.duration) })
  }
  const saveOnExit = useEffectEvent(savePosition)

  useEffect(() => {
    const element = video.current!
    const interval = setInterval(() => !element.paused && saveOnExit(element), 5000)
    return () => {
      clearInterval(interval)
      saveOnExit(element)
    }
  }, [])

  const toggle = (): void => {
    const element = video.current!
    if (element.paused) element.play().catch(() => {})
    else element.pause()
  }
  const skip = (seconds: number): void => {
    video.current!.currentTime += seconds
  }
  const stepFrame = (direction: 1 | -1): void => {
    video.current!.pause()
    skip(direction / (media?.fps || 60))
  }
  const changeVolume = (next: number): void => {
    setVolume(Math.round(Math.min(Math.max(next, 0), 1) * 100) / 100)
    setMuted(false)
  }

  const whole = { start: 0, end: duration }
  const canCut = Number.isFinite(duration) && duration > 0
  const mark = (edge: keyof Section): void => {
    if (!canCut) return
    const time = video.current!.currentTime
    setSection((old) => moveTrim(old ?? whole, edge, time, duration))
  }
  const exportSelection = (): void => {
    const partial = section && (section.start > 0 || section.end < duration)
    if (!section || isSection(section)) onExport(partial ? section : undefined)
  }
  async function save(part: Section): Promise<void> {
    setSaving(true)
    await onTrim(part)
    setSaving(false)
  }

  async function fail(): Promise<void> {
    if (src !== original) return setProblem('unplayable')
    setProblem('converting')
    const converted = await window.api.remux(clip.id)
    if (converted) {
      setSrc(converted)
      setProblem(undefined)
    } else setProblem('unplayable')
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    if (document.querySelector('dialog[open]')) return
    const field = event.target instanceof HTMLInputElement ? event.target.type : ''
    if (event.target instanceof HTMLSelectElement || (field && field !== 'range')) return
    // A button reached with the keyboard keeps Space for itself.
    if (event.key === ' ' && event.target instanceof HTMLButtonElement) return
    // A focused slider keeps its arrow keys.
    if (field === 'range' && event.key.startsWith('Arrow')) return
    const actions: Record<string, (() => void) | undefined> = {
      ' ': toggle,
      k: toggle,
      j: () => skip(-10),
      l: () => skip(10),
      ArrowLeft: event.shiftKey ? onPrevious : () => skip(-skipSeconds),
      ArrowRight: event.shiftKey ? onNext : () => skip(skipSeconds),
      ArrowUp: () => changeVolume(volume + 0.05),
      ArrowDown: () => changeVolume(volume - 0.05),
      p: onPrevious,
      n: onNext,
      m: () => setMuted(!muted),
      r: () => setLoop(!loop),
      f: onFullscreen,
      s: onFavorite,
      F2: onEdit,
      Delete: onDelete,
      ',': () => stepFrame(-1),
      '.': () => stepFrame(1),
      '-': () => setSpeed(stepSpeed(speed, -1)),
      '+': () => setSpeed(stepSpeed(speed, 1)),
      i: () => mark('start'),
      o: () => mark('end'),
      e: exportSelection,
      Escape: section ? () => setSection(undefined) : onClose
    }
    const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key]
    if (!action) return
    event.preventDefault()
    action()
  })

  // Nobody should hear a clip from a window that was closed to the tray.
  useEffect(() => window.api.onHidden(() => video.current?.pause()), [])

  useEffect(() => {
    const listener = (event: KeyboardEvent): void => onKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <>
      <div className="stage" data-playing={playing || undefined}>
        <video
          ref={video}
          src={src}
          autoPlay={autoStart}
          onClick={toggle}
          onDoubleClick={onFullscreen}
          onPlay={() => setPlaying(true)}
          onPause={(event) => {
            setPlaying(false)
            savePosition(event.currentTarget)
          }}
          onLoadedMetadata={(event) => {
            const element = event.currentTarget
            setDuration(element.duration)
            element.playbackRate = speed
            element.currentTime = resumePosition(resumeAt, element.duration)
          }}
          onEnded={() => autoNext && onAutoNext?.()}
          onError={fail}
        />
        {problem && (
          <div className="stage-message" role="alert">
            {problem === 'converting' ? (
              <>
                <p>Clip wird für die Wiedergabe vorbereitet …</p>
                <progress aria-label="Clip wird vorbereitet" />
              </>
            ) : (
              <>
                <p>
                  Dieser Clip kann hier nicht abgespielt werden. Meist fehlt der Videocodec, bei
                  HEVC zum Beispiel die Unterstützung durch die Grafikkarte. In OBS hilft H.264 oder
                  AV1.
                </p>
                <button className="button primary" onClick={() => window.api.openExternal(clip.id)}>
                  Mit Standardprogramm öffnen
                </button>
              </>
            )}
          </div>
        )}
      </div>
      <div className="controls">
        <SeekBar video={video} src={src} duration={duration} section={section} />
        {section && (
          <div className="control-row trim" role="group" aria-label="Schneiden">
            <button className="button" title="Anfang hier (I)" onClick={() => mark('start')}>
              Anfang setzen
            </button>
            <button className="button" title="Ende hier (O)" onClick={() => mark('end')}>
              Ende setzen
            </button>
            <span>
              {formatDuration(section.start)} – {formatDuration(section.end)}
            </span>
            <span className="spacer" />
            <button
              className="button primary"
              title="Ohne Neukodieren. Der Anfang liegt auf dem Keyframe davor."
              disabled={saving || !isSection(section)}
              onClick={() => save(section)}
            >
              {saving ? 'Wird gespeichert …' : 'Als neuen Clip speichern'}
            </button>
          </div>
        )}
        <div className="control-row">
          <Control icon="previous" label="Vorheriger Clip (Umschalt + Links)" action={onPrevious} />
          <Control
            icon={playing ? 'pause' : 'play'}
            label={playing ? 'Pause' : 'Abspielen'}
            action={toggle}
          />
          <Control icon="next" label="Nächster Clip (Umschalt + Rechts)" action={onNext} />
          <Control icon="frameBack" label="Ein Bild zurück (Komma)" action={() => stepFrame(-1)} />
          <Control icon="frameForward" label="Ein Bild vor (Punkt)" action={() => stepFrame(1)} />
          <Control
            icon={muted ? 'muted' : 'volume'}
            label="Stumm (M)"
            action={() => setMuted(!muted)}
            pressed={muted}
          />
          <input
            className="volume"
            type="range"
            aria-label="Lautstärke"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            style={{ '--fill': `${(muted ? 0 : volume) * 100}%` } as object}
            onChange={(event) => changeVolume(Number(event.target.value))}
          />
          <span className="spacer" />
          <select
            aria-label="Geschwindigkeit"
            value={speed}
            onChange={(event) => {
              setSpeed(Number(event.target.value))
              // Chosen with the mouse: give the keyboard shortcuts back to the player.
              if (!event.target.matches(':focus-visible')) event.target.blur()
            }}
          >
            {SPEEDS.map((value) => (
              <option key={value} value={value}>
                {String(value).replace('.', ',')}×
              </option>
            ))}
          </select>
          <Control
            icon="loop"
            label="Wiederholen (R)"
            action={() => setLoop(!loop)}
            pressed={loop}
          />
          <Control
            icon="autoplay"
            label="Nächsten Clip automatisch"
            action={() => setAutoNext(!autoNext)}
            pressed={autoNext}
          />
          <Control
            icon="scissors"
            label="Schneiden (I / O)"
            action={canCut ? () => setSection(section ? undefined : whole) : undefined}
            pressed={!!section}
          />
          <Control icon="export" label="Export to clipboard (E)" action={exportSelection} />
          <Control icon="fullscreen" label="Vollbild (F)" action={onFullscreen} />
        </div>
      </div>
    </>
  )
}
