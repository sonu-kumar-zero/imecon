import { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, session, shell } from 'electron'
import { basename, join } from 'path'
import { pathToFileURL } from 'url'
import { BOOK_EXTENSION, IMAGE_EXTENSIONS, SaveRequest, STICKER_EXTENSIONS, Template } from '@shared/types'
import * as ws from './workspace'
import * as lib from './library'

// imecon://img/<file> serves images from the open book's working folder;
// imecon://sticker/<file> serves the app-wide sticker library.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'imecon',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
  }
])

let win: BrowserWindow | null = null
let dirty = false

if (!app.requestSingleInstanceLock()) {
  app.quit()
}

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore()
    win.focus()
  }
})

function createWindow(): void {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 640,
    title: 'imecon',
    backgroundColor: '#fff8f0',
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })
  win.once('ready-to-show', () => win?.show())

  win.on('close', (e) => {
    if (!dirty || !win) return
    const choice = dialog.showMessageBoxSync(win, {
      type: 'warning',
      buttons: ['Cancel', 'Close without saving'],
      defaultId: 0,
      cancelId: 0,
      message: 'This book has unsaved changes.',
      detail: 'If you close now, the changes since your last save are lost.'
    })
    if (choice === 0) e.preventDefault()
  })

  // Open external links in the browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function registerIpc(): void {
  const bookFilter = { name: 'imecon book', extensions: [BOOK_EXTENSION] }
  const imageFilter = { name: 'Images', extensions: IMAGE_EXTENSIONS }

  ipcMain.handle('recent:list', () => ws.listRecent())
  ipcMain.handle('recent:remove', (_e, path: string) => ws.removeRecent(path))
  ipcMain.handle('book:new-session', () => ws.newSession())

  ipcMain.handle('book:open', async (_e, path?: string) => {
    if (!path) {
      const res = await dialog.showOpenDialog(win!, {
        title: 'Open a book',
        filters: [bookFilter],
        properties: ['openFile']
      })
      if (res.canceled || !res.filePaths[0]) return null
      path = res.filePaths[0]
    }
    try {
      return await ws.openBook(path)
    } catch (err) {
      dialog.showMessageBox(win!, {
        type: 'error',
        message: `Could not open ${basename(path)}`,
        detail: err instanceof Error ? err.message : String(err)
      })
      return null
    }
  })

  ipcMain.handle('book:save', async (_e, req: SaveRequest) => {
    let path = req.path
    if (!path || req.saveAs) {
      const res = await dialog.showSaveDialog(win!, {
        title: 'Save book',
        defaultPath: `${req.book.title || 'My book'}.${BOOK_EXTENSION}`,
        filters: [bookFilter]
      })
      if (res.canceled || !res.filePath) return null
      path = res.filePath.endsWith(`.${BOOK_EXTENSION}`) ? res.filePath : `${res.filePath}.${BOOK_EXTENSION}`
    }
    try {
      await ws.saveBook(req, path)
      return path
    } catch (err) {
      dialog.showMessageBox(win!, {
        type: 'error',
        message: 'Could not save the book',
        detail: err instanceof Error ? err.message : String(err)
      })
      return null
    }
  })

  ipcMain.handle('assets:import-files', async (_e, paths?: string[]) => {
    if (!paths) {
      const res = await dialog.showOpenDialog(win!, {
        title: 'Import photos',
        filters: [imageFilter],
        properties: ['openFile', 'multiSelections']
      })
      if (res.canceled) return []
      paths = res.filePaths
    }
    return ws.importFiles(paths)
  })

  ipcMain.handle('assets:import-folder', async () => {
    const res = await dialog.showOpenDialog(win!, {
      title: 'Import a folder of photos',
      properties: ['openDirectory']
    })
    if (res.canceled || !res.filePaths[0]) return []
    return ws.importFiles(await ws.listImagesInFolder(res.filePaths[0]))
  })

  ipcMain.on('book:set-dirty', (_e, value: boolean) => {
    dirty = value
  })

  ipcMain.handle('templates:list', () => lib.listTemplates())
  ipcMain.handle('templates:save', (_e, t: Template) => lib.saveTemplate(t))
  ipcMain.handle('templates:delete', (_e, id: string) => lib.deleteTemplate(id))

  ipcMain.handle('stickers:list', () => lib.listStickers())
  ipcMain.handle('stickers:import', async (_e, paths?: string[]) => {
    if (!paths) {
      const res = await dialog.showOpenDialog(win!, {
        title: 'Add your own stickers (PNG with a transparent background)',
        filters: [{ name: 'PNG images', extensions: STICKER_EXTENSIONS }],
        properties: ['openFile', 'multiSelections']
      })
      if (res.canceled) return []
      paths = res.filePaths
    }
    return lib.importStickers(paths)
  })
  ipcMain.handle('stickers:delete', (_e, id: string) => lib.deleteSticker(id))
  ipcMain.handle('stickers:to-book', (_e, ids: string[]) => lib.stickersToBook(ids))
  ipcMain.handle('stickers:from-book', (_e, file: string, name: string) => lib.bookImageToLibrary(file, name))

  ipcMain.handle('book:confirm-discard', async () => {
    if (!dirty) return true
    const res = await dialog.showMessageBox(win!, {
      type: 'warning',
      buttons: ['Cancel', 'Discard changes'],
      defaultId: 0,
      cancelId: 0,
      message: 'This book has unsaved changes.',
      detail: 'The changes since your last save will be lost.'
    })
    return res.response === 1
  })
}

app.whenReady().then(async () => {
  await ws.cleanWorkRoot()
  await ws.newSession()

  protocol.handle('imecon', async (request) => {
    const url = new URL(request.url)
    const dir = url.host === 'img' ? ws.imagesDir() : url.host === 'sticker' ? lib.stickersDir() : null
    if (!dir) return new Response('Not found', { status: 404 })
    const file = basename(decodeURIComponent(url.pathname))
    const res = await net.fetch(pathToFileURL(join(dir, file)).toString())
    const headers = new Headers(res.headers)
    headers.set('Access-Control-Allow-Origin', '*')
    return new Response(res.body, { status: res.status, headers })
  })

  // Let the font picker list the fonts installed on this computer.
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'local-fonts'))

  if (process.platform !== 'darwin') Menu.setApplicationMenu(null)
  registerIpc()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
