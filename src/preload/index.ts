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
  removeFolder: (folder) => ipcRenderer.invoke('folders:remove', folder)
}

contextBridge.exposeInMainWorld('api', api)
