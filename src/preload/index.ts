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
  confirmDiscard: () => ipcRenderer.invoke('book:confirm-discard'),

  templatesList: () => ipcRenderer.invoke('templates:list'),
  templateSave: (t) => ipcRenderer.invoke('templates:save', t),
  templateDelete: (id) => ipcRenderer.invoke('templates:delete', id),

  stickersList: () => ipcRenderer.invoke('stickers:list'),
  stickersImport: (paths) => ipcRenderer.invoke('stickers:import', paths),
  stickerDelete: (id) => ipcRenderer.invoke('stickers:delete', id),
  stickersToBook: (ids) => ipcRenderer.invoke('stickers:to-book', ids),
  bookImageToLibrary: (file, name) => ipcRenderer.invoke('stickers:from-book', file, name)
}

contextBridge.exposeInMainWorld('imecon', api)
