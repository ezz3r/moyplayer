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

export interface Library {
  clips: Clip[]
  folders: string[]
  missing: string[]
}

export interface Api {
  getLibrary(): Promise<Library>
  onLibrary(listener: (library: Library) => void): () => void
  addFolder(): Promise<void>
  removeFolder(folder: string): Promise<void>
}
