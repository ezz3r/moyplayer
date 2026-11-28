import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { Api } from '../shared/types'

function subscribe<T>(channel: string, listener: (value: T) => void): () => void {
  const handler = (_event: IpcRendererEvent, value: T): void => listener(value)
  ipcRenderer.on(channel, handler)
  return () => void ipcRenderer.removeListener(channel, handler)
}

const api: Api = {
  getLibrary: () => ipcRenderer.invoke('library:get'),
  onLibrary: (listener) => subscribe('library:changed', listener),
  onMedia: (listener) => subscribe('media:changed', listener),
  addFolder: () => ipcRenderer.invoke('folders:add'),
  removeFolder: (folder) => ipcRenderer.invoke('folders:remove', folder),
  updateMeta: (id, patch) => ipcRenderer.invoke('meta:update', id, patch),
  markSeen: (ids) => ipcRenderer.invoke('meta:mark-seen', ids),
  remux: (id) => ipcRenderer.invoke('media:remux', id),
  openExternal: (id) => ipcRenderer.invoke('clip:open', id),
  trash: (ids) => ipcRenderer.invoke('clips:trash', ids),
  showInFolder: (id) => ipcRenderer.invoke('clip:show', id),
  trimClip: (id, section) => ipcRenderer.invoke('clip:trim', id, section),
  exportClip: (id, maxMb, section) => ipcRenderer.invoke('clip:export', id, maxMb, section),
  copyPaths: (ids) => ipcRenderer.invoke('clips:copy-paths', ids),
  copyFiles: (ids) => ipcRenderer.invoke('clips:copy-files', ids),
  startDrag: (ids) => ipcRenderer.send('clips:drag', ids),
  getAutostart: () => ipcRenderer.invoke('autostart:get'),
  setAutostart: (enabled) => ipcRenderer.invoke('autostart:set', enabled),
  getBackground: () => ipcRenderer.invoke('background:get'),
  setBackground: (enabled) => ipcRenderer.invoke('background:set', enabled),
  onHidden: (listener) => subscribe('window:hidden', listener),
  storageInfo: () => ipcRenderer.invoke('storage:info'),
  rebuildThumbnails: () => ipcRenderer.invoke('storage:rebuild'),
  openDataFolder: () => ipcRenderer.invoke('storage:open')
}

contextBridge.exposeInMainWorld('api', api)
