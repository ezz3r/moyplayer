import { useEffect, useState } from 'react'
import { Modal } from './Dialogs'
import { Icon } from './Icon'

interface Props {
  folders: string[]
  missing: string[]
  onClose: () => void
}

export function SettingsDialog({ folders, missing, onClose }: Props) {
  const [autostart, setAutostart] = useState<boolean | null>(null)

  useEffect(() => {
    window.api.getAutostart().then(setAutostart)
  }, [])

  return (
    <Modal onClose={onClose}>
      <h2>Einstellungen</h2>
      <h3>Clip-Ordner</h3>
      <p className="muted">
        Unterordner erscheinen links als Spiel oder Kategorie. Beim Entfernen bleiben alle Dateien
        erhalten.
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
      {autostart !== null && (
        <label className="check">
          <input
            type="checkbox"
            checked={autostart}
            onChange={(event) => {
              setAutostart(event.target.checked)
              window.api.setAutostart(event.target.checked)
            }}
          />
          MoyPlayer mit Windows starten
        </label>
      )}
      <div className="dialog-actions">
        <button className="button primary" onClick={onClose} data-default>
          Fertig
        </button>
      </div>
    </Modal>
  )
}
