import { useEffect, useRef, type ReactNode } from 'react'
import { cleanTags } from '../../../shared/tags'
import type { Clip, ClipMeta } from '../../../shared/types'
import { defaultTitle } from '../lib/games'

/** Native modal dialog: focus trap and Escape come with it. */
export function Modal(props: { onClose: () => void; className?: string; children: ReactNode }) {
  const { onClose, className, children } = props
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
    // React's autoFocus runs while the dialog is still closed, so a default is set here.
    dialog.current!.querySelector<HTMLElement>('[data-default]')?.focus()
  }, [])
  return (
    <dialog ref={dialog} className={className} onClose={onClose}>
      {children}
    </dialog>
  )
}

interface EditProps {
  clip: Clip
  meta: ClipMeta
  onSave: (patch: ClipMeta) => void
  onClose: () => void
}

export function EditDialog({ clip, meta, onSave, onClose }: EditProps) {
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const title = String(data.get('title')).trim()
          onSave({
            title: title === defaultTitle(clip) ? '' : title,
            tags: cleanTags(String(data.get('tags')).split(','))
          })
          onClose()
        }}
      >
        <h2>Clip bearbeiten</h2>
        <label>
          Titel
          <input
            name="title"
            defaultValue={meta.title || defaultTitle(clip)}
            maxLength={200}
            autoFocus
          />
        </label>
        <label>
          Tags, mit Komma getrennt
          <input name="tags" defaultValue={meta.tags?.join(', ')} placeholder="ace, lustig" />
        </label>
        <p className="muted">Der Dateiname bleibt unverändert: {clip.name}</p>
        <div className="dialog-actions">
          <button type="button" className="button" onClick={onClose}>
            Abbrechen
          </button>
          <button className="button primary">Speichern</button>
        </div>
      </form>
    </Modal>
  )
}

interface DeleteProps {
  names: string[]
  onConfirm: () => void
  onClose: () => void
}

export function DeleteDialog({ names, onConfirm, onClose }: DeleteProps) {
  return (
    <Modal onClose={onClose}>
      <h2>{names.length === 1 ? 'Clip löschen?' : `${names.length} Clips löschen?`}</h2>
      <p>
        {names.length === 1 ? `„${names[0]}“ wird` : 'Die Dateien werden'} in den Papierkorb
        verschoben.
      </p>
      <div className="dialog-actions">
        <button className="button" onClick={onClose} autoFocus>
          Abbrechen
        </button>
        <button
          className="button danger"
          onClick={() => {
            onClose()
            onConfirm()
          }}
        >
          In den Papierkorb
        </button>
      </div>
    </Modal>
  )
}
