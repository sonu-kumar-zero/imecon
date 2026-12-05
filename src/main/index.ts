import { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, session, shell } from 'electron'
import { existsSync, promises as fs } from 'fs'
import { basename, join, resolve } from 'path'
import { pathToFileURL } from 'url'
import { BOOK_EXTENSION, IMAGE_EXTENSIONS, PACK_EXTENSION, PublishRequest, SaveRequest, STICKER_EXTENSIONS, Template } from '@shared/types'
import * as ws from './workspace'
import * as lib from './library'
import * as packs from './packs'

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

const OPENABLE = [`.${BOOK_EXTENSION}`, `.${PACK_EXTENSION}`]

/** The .imecon or .imeconbook file named on a command line (double-clicking one passes its path). */
function bookArg(argv: string[]): string | null {
  return argv.slice(1).find((a) => OPENABLE.some((ext) => a.toLowerCase().endsWith(ext)) && existsSync(a)) ?? null
}

/** A book to open once the window is ready to ask for it. */
let startupFile: string | null = bookArg(process.argv)

function openInWindow(path: string): void {
  if (win && !win.webContents.isLoading()) win.webContents.send('app:open-file', path)
  else startupFile = path
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
}

// Opening a book while imecon is already running: the second launch hands it over here.
app.on('second-instance', (_e, argv) => {
  if (win) {
    if (win.isMinimized()) win.restore()
    win.focus()
  }
  const file = bookArg(argv)
  if (file) openInWindow(file)
})

// macOS delivers double-clicked files with this event instead of the command line.
app.on('open-file', (e, path) => {
  e.preventDefault()
  openInWindow(path)
})

function createWindow(): void {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 640,
    title: 'imecon',
    backgroundColor: '#fff8f0',
    // macOS takes the icon from the app bundle; elsewhere the window needs it.
    ...(process.platform === 'darwin' ? {} : { icon: join(app.getAppPath(), 'resources/icon.png') }),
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

  ipcMain.handle('export:choose-pdf', async (_e, name: string) => {
    const res = await dialog.showSaveDialog(win!, {
      title: 'Export PDF',
      defaultPath: `${name}.pdf`,
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    })
    if (res.canceled || !res.filePath) return null
    return res.filePath.toLowerCase().endsWith('.pdf') ? res.filePath : `${res.filePath}.pdf`
  })
  ipcMain.handle('export:choose-folder', async () => {
    const res = await dialog.showOpenDialog(win!, {
      title: 'Choose a folder for the page images',
      properties: ['openDirectory', 'createDirectory']
    })
    return res.canceled || !res.filePaths[0] ? null : res.filePaths[0]
  })
  ipcMain.handle('export:write', async (_e, path: string, bytes: Uint8Array, folder?: string) => {
    const target = folder ? join(folder, basename(path)) : path
    await fs.writeFile(target, bytes)
    return target
  })
  ipcMain.on('export:show', (_e, path: string) => shell.showItemInFolder(path))

  const packFilter = { name: 'imecon ready-made book', extensions: [PACK_EXTENSION] }
  const showError = (message: string, err: unknown): void => {
    dialog.showMessageBox(win!, { type: 'error', message, detail: err instanceof Error ? err.message : String(err) })
  }

  ipcMain.handle('packs:list', () => packs.listPacks())
  ipcMain.handle('packs:previews', (_e, id: string) => packs.packPreviews(id))
  ipcMain.handle('packs:remove', (_e, id: string) => packs.removePack(id))
  ipcMain.handle('packs:start', async (_e, id: string) => {
    try {
      return await packs.startPack(id)
    } catch (err) {
      showError('Could not open this ready-made book', err)
      return null
    }
  })
  ipcMain.handle('packs:import', async (_e, paths?: string[]) => {
    if (!paths) {
      const res = await dialog.showOpenDialog(win!, {
        title: 'Import ready-made books',
        filters: [packFilter],
        properties: ['openFile', 'multiSelections']
      })
      if (res.canceled) return []
      paths = res.filePaths
    }
    try {
      return await packs.importPacks(paths)
    } catch (err) {
      showError('Could not import the ready-made book', err)
      return []
    }
  })
  ipcMain.handle('packs:publish', async (_e, req: PublishRequest) => {
    let path = req.path
    const toLibrary = !path
    if (!path) {
      const res = await dialog.showSaveDialog(win!, {
        title: 'Publish ready-made book',
        defaultPath: `${req.meta.name || 'Ready-made book'}.${PACK_EXTENSION}`,
        filters: [packFilter]
      })
      if (res.canceled || !res.filePath) return null
      path = res.filePath.endsWith(`.${PACK_EXTENSION}`) ? res.filePath : `${res.filePath}.${PACK_EXTENSION}`
    } else if (app.isPackaged) {
      return null
    }
    try {
      await packs.writePack(req, path, toLibrary)
      return path
    } catch (err) {
      showError('Could not publish the ready-made book', err)
      return null
    }
  })

  // Developer pack builder (npm run build:packs): renders the bundled books, then quits.
  ipcMain.handle('dev:pack-build-dir', async () => {
    const dir = !app.isPackaged && process.env['IMECON_BUILD_PACKS']
    if (!dir) return null
    await fs.mkdir(resolve(dir), { recursive: true })
    return resolve(dir)
  })
  ipcMain.handle('dev:write-image', async (_e, name: string, bytes: Uint8Array) => {
    if (app.isPackaged) throw new Error('not available')
    await fs.writeFile(join(ws.imagesDir(), basename(name)), bytes)
    return basename(name)
  })
  ipcMain.on('dev:quit', () => {
    if (!app.isPackaged) app.exit(0)
  })

  ipcMain.handle('app:startup-file', () => {
    const f = startupFile
    startupFile = null
    return f
  })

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
