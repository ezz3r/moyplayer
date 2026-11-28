import type { Section } from './section'

export interface Clip {
  id: string
  path: string
  /** File name without extension. */
  name: string
  /** First sub folder below the clip root ("game"), empty for files directly in the root. */
  folder: string
  size: number
  mtime: number
}

export interface MediaInfo {
  /** Seconds, 0 if unknown. */
  duration: number
  width: number
  height: number
  fps: number
}

export type MediaRecord = Record<string, MediaInfo>

/** User data of a clip. The video file itself is never changed. */
export interface ClipMeta {
  /** Own title, shown instead of the file name. */
  title?: string
  favorite?: boolean
  tags?: string[]
  /** Playback position in seconds to resume at, 0 for none. */
  position?: number
  /** Opened in the player at least once, or marked as seen. */
  seen?: boolean
}

export interface Library {
  clips: Clip[]
  folders: string[]
  missing: string[]
  media: MediaRecord
  meta: Record<string, ClipMeta>
}

export interface StorageInfo {
  version: string
  cacheBytes: number
}

export type ExportResult = 'copied' | 'too-long' | 'failed'

export interface Api {
  getLibrary(): Promise<Library>
  onLibrary(listener: (library: Library) => void): () => void
  onMedia(listener: (media: MediaRecord) => void): () => void
  addFolder(): Promise<void>
  removeFolder(folder: string): Promise<void>
  updateMeta(id: string, patch: ClipMeta): Promise<void>
  markSeen(ids: string[]): Promise<void>
  /** Rewraps a file the player cannot read into MP4 and returns its URL, null on failure. */
  remux(id: string): Promise<string | null>
  openExternal(id: string): Promise<void>
  /** Moves the files to the recycle bin. Returns the names of those that failed. */
  trash(ids: string[]): Promise<string[]>
  showInFolder(id: string): Promise<void>
  /** Saves the part as a new clip next to the original. Returns its name, null on failure. */
  trimClip(id: string, section: Section): Promise<string | null>
  /** Puts the clip, or a part of it, on the clipboard as a file of at most maxMb. */
  exportClip(id: string, maxMb: number, section?: Section): Promise<ExportResult>
  copyPaths(ids: string[]): Promise<void>
  /** Puts the files on the clipboard (paths as text outside Windows). */
  copyFiles(ids: string[]): Promise<boolean>
  startDrag(ids: string[]): void
  /** null where autostart is not available (development or not Windows/macOS). */
  getAutostart(): Promise<boolean | null>
  setAutostart(enabled: boolean): Promise<void>
  /** Whether closing the window keeps the app running in the notification area. */
  getBackground(): Promise<boolean>
  setBackground(enabled: boolean): Promise<void>
  onHidden(listener: () => void): () => void
  storageInfo(): Promise<StorageInfo>
  rebuildThumbnails(): Promise<void>
  openDataFolder(): Promise<void>
}
