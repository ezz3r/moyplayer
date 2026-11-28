import type { Clip } from '../../../shared/types'

/** Folder names often come from the game's executable; the technical ending is not shown. */
export const gameName = (folder: string): string =>
  folder.replace(/[-_ ](Win64|Win32|WinGDK)[-_ ]Shipping$/i, '') || 'Ohne Ordner'

/** The file name without the "<folder> - " OBS setups often put in front. */
export function defaultTitle(clip: Clip): string {
  const prefix = `${clip.folder} - `
  const repeated = clip.folder && clip.name.startsWith(prefix) && clip.name.length > prefix.length
  return repeated ? clip.name.slice(prefix.length) : clip.name
}

export interface Game {
  name: string
  count: number
  /** Disk space of all its clips. */
  bytes: number
  /** The newest clip, used as cover. */
  latest: Clip
}

/** All games with clips, in alphabetical order. */
export function listGames(clips: Clip[]): Game[] {
  const games = new Map<string, Game>()
  for (const clip of clips) {
    const name = gameName(clip.folder)
    const game = games.get(name)
    if (!game) games.set(name, { name, count: 1, bytes: clip.size, latest: clip })
    else {
      game.count++
      game.bytes += clip.size
      if (clip.mtime > game.latest.mtime) game.latest = clip
    }
  }
  return [...games.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'))
}
