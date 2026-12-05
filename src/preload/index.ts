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
  bookImageToLibrary: (file, name) => ipcRenderer.invoke('stickers:from-book', file, name),

  exportChoosePdf: (name) => ipcRenderer.invoke('export:choose-pdf', name),
  exportChooseFolder: () => ipcRenderer.invoke('export:choose-folder'),
  exportWrite: (path, bytes, folder) => ipcRenderer.invoke('export:write', path, bytes, folder),
  showInFolder: (path) => ipcRenderer.send('export:show', path),

  packsList: () => ipcRenderer.invoke('packs:list'),
  packPreviews: (id) => ipcRenderer.invoke('packs:previews', id),
  packImport: (paths) => ipcRenderer.invoke('packs:import', paths),
  packRemove: (id) => ipcRenderer.invoke('packs:remove', id),
  packStart: (id) => ipcRenderer.invoke('packs:start', id),
  packPublish: (req) => ipcRenderer.invoke('packs:publish', req),

  devPackBuildDir: () => ipcRenderer.invoke('dev:pack-build-dir'),
  devWriteImage: (name, bytes) => ipcRenderer.invoke('dev:write-image', name, bytes),
  devQuit: () => ipcRenderer.send('dev:quit'),

  takeStartupFile: () => ipcRenderer.invoke('app:startup-file'),
  onOpenFile: (cb) => {
    const listener = (_e: Electron.IpcRendererEvent, path: string): void => cb(path)
    ipcRenderer.on('app:open-file', listener)
    return () => ipcRenderer.removeListener('app:open-file', listener)
  }
}

contextBridge.exposeInMainWorld('imecon', api)
