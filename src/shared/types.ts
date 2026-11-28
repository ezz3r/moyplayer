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

export interface Library {
  clips: Clip[]
  folders: string[]
  missing: string[]
  media: MediaRecord
}

export interface Api {
  getLibrary(): Promise<Library>
  onLibrary(listener: (library: Library) => void): () => void
  onMedia(listener: (media: MediaRecord) => void): () => void
  addFolder(): Promise<void>
  removeFolder(folder: string): Promise<void>
}
