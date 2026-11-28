import { useEffect, useState, type ReactNode } from 'react'
import type { Clip, StorageInfo } from '../../../shared/types'
import { formatSize } from '../lib/format'
import { isExportLimit } from '../../../shared/limit'
import { SPEEDS } from '../lib/playback'
import { ACCENTS, CARD_SIZES, SKIPS, type Prefs } from '../lib/prefs'
import { readPref, usePref } from '../lib/usePref'
import { Modal } from './Dialogs'
import { Icon, type IconName } from './Icon'

const PAGES = {
  general: { label: 'Allgemein', icon: 'settings' },
  look: { label: 'Darstellung', icon: 'palette' },
  playback: { label: 'Wiedergabe', icon: 'play' },
  library: { label: 'Bibliothek', icon: 'folder' },
  keys: { label: 'Tastenkürzel', icon: 'keyboard' }
} satisfies Record<string, { label: string; icon: IconName }>

type PageId = keyof typeof PAGES

const SHORTCUTS = [
  ['Strg + 1 / Strg + 2', 'Home / Clips'],
  ['Strg + 3', 'Zufallsmodus'],
  ['Strg + F', 'Clips suchen'],
  ['Strg + A, Entf', 'Alle auswählen, Auswahl löschen'],
  ['Strg + Komma', 'Einstellungen'],
  ['Leertaste, K', 'Abspielen / Pause'],
  ['Links / Rechts', 'Zurück / vor springen'],
  ['J / L', '10 Sekunden zurück / vor'],
  ['Komma / Punkt', 'Ein Bild zurück / vor'],
  ['Umschalt + Links / Rechts, P / N', 'Vorheriger / nächster Clip'],
  ['Hoch / Runter', 'Lautstärke'],
  ['M, R, F', 'Stumm, Wiederholen, Vollbild'],
  ['Minus / Plus', 'Tempo'],
  ['I / O', 'Schneiden: Anfang / Ende setzen'],
  ['E', 'Export to clipboard'],
  ['S, F2, Entf', 'Favorit, Titel und Tags, Löschen'],
  ['Esc', 'Zurück']
]

function Row({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <label className="row">
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
      {children}
    </label>
  )
}

interface SwitchProps {
  label: string
  note?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

function Switch({ label, note, checked, onChange }: SwitchProps) {
  return (
    <Row label={label} note={note}>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </Row>
  )
}

type SwitchKey = { [K in keyof Prefs]: Prefs[K] extends boolean ? K : never }[keyof Prefs]

function PrefSwitch({ pref, ...text }: { pref: SwitchKey; label: string; note?: string }) {
  const [checked, set] = usePref(pref)
  return <Switch {...text} checked={checked} onChange={set} />
}

interface ChoiceProps<K extends keyof Prefs> {
  pref: K
  label: string
  note?: string
  options: [Prefs[K], string][]
}

function PrefChoice<K extends keyof Prefs>({ pref, label, note, options }: ChoiceProps<K>) {
  const [value, set] = usePref(pref)
  return (
    <Row label={label} note={note}>
      <select
        value={String(value)}
        onChange={(event) =>
          set(options.find(([option]) => String(option) === event.target.value)![0])
        }
      >
        {options.map(([option, text]) => (
          <option key={String(option)} value={String(option)}>
            {text}
          </option>
        ))}
      </select>
    </Row>
  )
}

function ExportLimit() {
  const [limit, setLimit] = usePref('exportMaxMb')
  return (
    <Row
      label="Export to clipboard: maximale Größe (MB)"
      note="1 bis 2000. Größere Clips werden dafür verkleinert."
    >
      <input
        className="number"
        type="number"
        min={1}
        max={2000}
        defaultValue={limit}
        // Only valid numbers are stored, so the field can be empty while typing.
        onChange={(event) => {
          const next = event.target.valueAsNumber
          if (isExportLimit(next)) setLimit(next)
        }}
        onBlur={(event) => (event.target.value = String(readPref('exportMaxMb')))}
      />
    </Row>
  )
}

function General() {
  // null: not available, for example autostart during development.
  const [autostart, setAutostart] = useState<boolean | null>(null)
  const [background, setBackground] = useState(false)

  useEffect(() => {
    window.api.getAutostart().then(setAutostart)
    window.api.getBackground().then(setBackground)
  }, [])

  return (
    <>
      <PrefChoice
        pref="startPage"
        label="Startseite"
        options={[
          ['home', 'Home'],
          ['clips', 'Clips']
        ]}
      />
      {autostart !== null && (
        <Switch
          label="Mit Windows starten"
          checked={autostart}
          onChange={(next) => {
            setAutostart(next)
            window.api.setAutostart(next)
          }}
        />
      )}
      <Switch
        label="Im Hintergrund weiterlaufen"
        note="Schließen legt moyplayer in den Infobereich neben der Uhr. Dort lässt er sich beenden."
        checked={background}
        onChange={(next) => {
          setBackground(next)
          window.api.setBackground(next)
        }}
      />
      <PrefSwitch
        pref="confirmDelete"
        label="Vor dem Löschen nachfragen"
        note="Gelöschte Clips landen immer im Papierkorb."
      />
      <ExportLimit />
    </>
  )
}

function Look() {
  const [accent, setAccent] = usePref('accent')
  return (
    <>
      <fieldset className="row">
        <legend className="sr-only">Akzentfarbe</legend>
        <span aria-hidden="true">Akzentfarbe</span>
        <span className="swatches">
          {Object.entries(ACCENTS).map(([id, { label, color }]) => (
            <input
              key={id}
              type="radio"
              name="accent"
              aria-label={label}
              title={label}
              style={{ background: color }}
              checked={accent === id}
              onChange={() => setAccent(id)}
            />
          ))}
        </span>
      </fieldset>
      <PrefChoice
        pref="cardSize"
        label="Kartengröße"
        note="Auf der Clips-Seite"
        options={Object.entries(CARD_SIZES).map(([id, size]) => [id, size.label])}
      />
      <PrefSwitch pref="groupByDay" label="Clips nach Tagen gruppieren" />
      <PrefSwitch
        pref="hoverPreview"
        label="Vorschau beim Überfahren"
        note="Spielt den Clip stumm ab, solange die Maus darauf steht."
      />
    </>
  )
}

function PlaybackSettings() {
  const [volume, setVolume] = usePref('volume')
  const [, setMuted] = usePref('muted')
  return (
    <>
      <PrefSwitch pref="autoplay" label="Clips beim Öffnen sofort abspielen" />
      <PrefSwitch pref="autoplayNext" label="Danach den nächsten Clip abspielen" />
      <PrefSwitch pref="loop" label="Clip wiederholen" />
      <PrefSwitch
        pref="resume"
        label="Wiedergabeposition merken"
        note="Angefangene Clips erscheinen auf Home unter Weiterschauen."
      />
      <PrefSwitch pref="openFullscreen" label="Clips im Vollbild öffnen" />
      <Row label="Lautstärke" note={`${Math.round(volume * 100)} %`}>
        <input
          className="volume"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          style={{ '--fill': `${volume * 100}%` } as object}
          onChange={(event) => {
            setVolume(Number(event.target.value))
            setMuted(false)
          }}
        />
      </Row>
      <PrefChoice
        pref="speed"
        label="Tempo beim Öffnen"
        options={SPEEDS.map((speed) => [speed, `${String(speed).replace('.', ',')}×`])}
      />
      <PrefChoice
        pref="skipSeconds"
        label="Sprungweite der Pfeiltasten"
        options={SKIPS.map((seconds) => [seconds, `${seconds} Sekunden`])}
      />
    </>
  )
}

interface LibraryProps {
  folders: string[]
  missing: string[]
  clips: Clip[]
}

function LibrarySettings({ folders, missing, clips }: LibraryProps) {
  const [info, setInfo] = useState<StorageInfo>()
  const [rebuilding, setRebuilding] = useState(false)
  const bytes = clips.reduce((sum, clip) => sum + clip.size, 0)

  useEffect(() => {
    window.api.storageInfo().then(setInfo)
  }, [])

  return (
    <>
      <h4>Clip-Ordner</h4>
      <p className="muted">
        Jeder Unterordner zählt als Spiel. Beim Entfernen bleiben alle Dateien erhalten.
      </p>
      <ul className="folders">
        {folders.map((folder) => (
          <li key={folder}>
            <span>
              {folder}
              {missing.includes(folder) && <em> (nicht gefunden)</em>}
            </span>
            <button
              className="control"
              aria-label={`${folder} entfernen`}
              title="Entfernen"
              onClick={() => window.api.removeFolder(folder)}
            >
              <Icon name="close" />
            </button>
          </li>
        ))}
      </ul>
      <button className="button" onClick={() => window.api.addFolder()}>
        <Icon name="plus" /> Ordner hinzufügen
      </button>
      <h4>Speicher</h4>
      <dl className="storage">
        <dt>{clips.length} Clips</dt>
        <dd>{formatSize(bytes)}</dd>
        <dt>Vorschaubilder und Zwischenspeicher</dt>
        <dd>{info ? formatSize(info.cacheBytes) : '…'}</dd>
      </dl>
      <div className="button-row">
        <button
          className="button"
          disabled={rebuilding}
          onClick={async () => {
            setRebuilding(true)
            await window.api.rebuildThumbnails()
            setInfo(await window.api.storageInfo())
            setRebuilding(false)
          }}
        >
          {rebuilding ? 'Wird erstellt …' : 'Vorschaubilder neu erstellen'}
        </button>
        <button className="button" onClick={() => window.api.openDataFolder()}>
          Datenordner öffnen
        </button>
      </div>
      {info && <p className="muted version">moyplayer {info.version}</p>}
    </>
  )
}

export function SettingsDialog(props: LibraryProps & { onClose: () => void }) {
  const [page, setPage] = useState<PageId>('general')

  return (
    <Modal onClose={props.onClose} className="settings">
      <nav aria-label="Einstellungen">
        <h2>Einstellungen</h2>
        {(Object.keys(PAGES) as PageId[]).map((id) => (
          <button
            key={id}
            className="settings-tab"
            aria-current={page === id ? 'page' : undefined}
            onClick={() => setPage(id)}
          >
            <Icon name={PAGES[id].icon} size={16} /> {PAGES[id].label}
          </button>
        ))}
      </nav>
      <section aria-label={PAGES[page].label}>
        <h3>{PAGES[page].label}</h3>
        <div className="settings-body">
          {page === 'general' && <General />}
          {page === 'look' && <Look />}
          {page === 'playback' && <PlaybackSettings />}
          {page === 'library' && <LibrarySettings {...props} />}
          {page === 'keys' && (
            <dl className="shortcuts">
              {SHORTCUTS.map(([keys, action]) => (
                <div key={keys}>
                  <dt>{action}</dt>
                  <dd>
                    <kbd>{keys}</kbd>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="dialog-actions">
          <button className="button primary" onClick={props.onClose} data-default>
            Fertig
          </button>
        </div>
      </section>
    </Modal>
  )
}
