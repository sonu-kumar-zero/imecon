import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type { ImeconApi } from '@shared/types'

const api: ImeconApi = {
  platform: process.platform,
  recentList: () => ipcRenderer.invoke('recent:list'),
  recentRemove: (path) => ipcRenderer.invoke('recent:remove', path),
  newSession: () => ipcRenderer.invoke('book:new-session'),
  openBook: (path) => ipcRenderer.invoke('book:open', path),
  saveBook: (req) => ipcRenderer.invoke('book:save', req),
  importFiles: (paths) => ipcRenderer.invoke('assets:import-files', paths),
  importFolder: () => ipcRenderer.invoke('assets:import-folder'),
  pathForFile: (file) => webUtils.getPathForFile(file),
  setDirty: (dirty) => ipcRenderer.send('book:set-dirty', dirty),
  confirmDiscard: () => ipcRenderer.invoke('book:confirm-discard')
}

contextBridge.exposeInMainWorld('imecon', api)
